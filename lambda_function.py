import boto3
import json
import datetime
from datetime import timezone
import os

# Initialize AWS Clients
ec2_client = boto3.client('ec2')
sns_client = boto3.client('sns')
s3_client = boto3.client('s3')

# Get configuration from AWS Lambda Environment Variables
SNS_TOPIC_ARN = os.environ.get('SNS_TOPIC_ARN', '')
S3_BUCKET_NAME = os.environ.get('S3_BUCKET_NAME', '')

def lambda_handler(event, context):
    print("Cloud Cost Leak Detection has started...")
    
    # This dictionary will store our report
    leaks = {
        "idle_ec2_instances": [],
        "unattached_ebs_volumes": [],
        "unused_elastic_ips": [],
        "old_snapshots": []
    }
    
    # -------------------------------------------------------------
    # 1. Detect Unattached EBS Volumes (Not in use)
    # -------------------------------------------------------------
    try:
        # 'available' status means the volume is not attached to any EC2 instance
        volumes = ec2_client.describe_volumes(Filters=[{'Name': 'status', 'Values': ['available']}])
        for vol in volumes['Volumes']:
            leaks["unattached_ebs_volumes"].append({
                "VolumeId": vol['VolumeId'],
                "Size_GB": vol['Size'],
                "Type": vol['VolumeType']
            })
    except Exception as e:
        print(f"Error checking EBS volumes: {e}")

    # -------------------------------------------------------------
    # 2. Detect Unused Elastic IPs
    # -------------------------------------------------------------
    try:
        addresses = ec2_client.describe_addresses()
        for eip in addresses['Addresses']:
            # If there is no InstanceId, it means this IP is unused
            if 'InstanceId' not in eip and 'NetworkInterfaceId' not in eip:
                leaks["unused_elastic_ips"].append({
                    "PublicIp": eip['PublicIp'],
                    "AllocationId": eip.get('AllocationId', 'N/A')
                })
    except Exception as e:
        print(f"Error checking Elastic IPs: {e}")

    # -------------------------------------------------------------
    # 3. Detect Old Snapshots (Older than 30 days)
    # -------------------------------------------------------------
    try:
        # Only list snapshots owned by our own account
        snapshots = ec2_client.describe_snapshots(OwnerIds=['self'])
        
        # Calculate the date 30 days ago
        thirty_days_ago = datetime.datetime.now(timezone.utc) - datetime.timedelta(days=30)
        
        for snap in snapshots['Snapshots']:
            if snap['StartTime'] < thirty_days_ago:
                leaks["old_snapshots"].append({
                    "SnapshotId": snap['SnapshotId'],
                    "VolumeSize_GB": snap['VolumeSize'],
                    "Age_Days": (datetime.datetime.now(timezone.utc) - snap['StartTime']).days
                })
    except Exception as e:
        print(f"Error checking Snapshots: {e}")

    # -------------------------------------------------------------
    # 4. Detect Idle EC2 Instances (In 'stopped' state)
    # -------------------------------------------------------------
    try:
        # Stopped instances still incur EBS volume costs, making them a cost leak
        instances = ec2_client.describe_instances(Filters=[{'Name': 'instance-state-name', 'Values': ['stopped']}])
        for reservation in instances['Reservations']:
            for inst in reservation['Instances']:
                leaks["idle_ec2_instances"].append({
                    "InstanceId": inst['InstanceId'],
                    "InstanceType": inst['InstanceType'],
                    "State": inst['State']['Name']
                })
    except Exception as e:
        print(f"Error checking EC2 instances: {e}")

    # Print Final Report (This will be saved in AWS CloudWatch Logs)
    print("Cost Leak Detection Report:")
    report_json = json.dumps(leaks, indent=4)
    print(report_json)
    
    # -------------------------------------------------------------
    # 5. Save the Report to AWS S3 Bucket (For Auditing)
    # -------------------------------------------------------------
    if S3_BUCKET_NAME:
        try:
            timestamp = datetime.datetime.now(timezone.utc).strftime("%Y-%m-%d_%H-%M-%S")
            file_name = f"cost-leak-report-{timestamp}.json"
            
            s3_client.put_object(
                Bucket=S3_BUCKET_NAME,
                Key=file_name,
                Body=report_json,
                ContentType='application/json'
            )
            print(f"Report saved to S3 bucket '{S3_BUCKET_NAME}' as '{file_name}'!")
        except Exception as e:
            print(f"Error saving report to S3: {e}")

    # -------------------------------------------------------------
    # 6. Send Email Alert via AWS SNS if any leak is found
    # -------------------------------------------------------------
    total_leaks = len(leaks["unattached_ebs_volumes"]) + len(leaks["unused_elastic_ips"]) + len(leaks["old_snapshots"]) + len(leaks["idle_ec2_instances"])
    
    # If 1 or more leaks are found and Topic ARN is set, send an email
    if total_leaks > 0 and SNS_TOPIC_ARN:
        try:
            email_subject = f"AWS Cost Leak Alert! 🚨 ({total_leaks} Leaks Found)"
            email_body = (
                "Hello Admin,\n\n"
                "Cloud Cost Leak Detector has found some unnecessary resources "
                "running in your AWS Account. Please review them to save money.\n\n"
                "Here are the details:\n\n"
                f"{report_json}\n\n"
                "Regards,\nDevOps Automation Bot"
            )
            
            sns_client.publish(
                TopicArn=SNS_TOPIC_ARN,
                Subject=email_subject,
                Message=email_body
            )
            print("Email alert sent successfully!")
        except Exception as e:
            print(f"Error sending email: {e}")

    # Return the Lambda response (with CORS headers)
    return {
        'statusCode': 200,
        'headers': {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        },
        'body': report_json
    }

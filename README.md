# Cloud Cost Leak Detector using AWS
*(FinOps + DevOps Based Automated Cost Optimization Platform)*

## 1. Overview
Organizations often leave unused or underutilized AWS resources running, which causes unnecessary cloud expenses known as **Cloud Cost Leaks**. Manual identification of these issues is difficult and often ignored, leading to financial waste.

This project is an automated AWS-based platform that continuously scans cloud resources, identifies cost leaks, stores reports, sends real-time email alerts to administrators, and displays the live status on a Web Dashboard. The system combines **FinOps** (Financial Operations) and **DevOps** automation to improve cloud efficiency and reduce operational costs.

## 2. Features Detected
*   **Idle EC2 Instances:** Detects instances that are in a `stopped` state but are still incurring EBS volume costs.
*   **Unattached EBS Volumes:** Identifies EBS volumes with an `available` status that are not attached to any EC2 instance.
*   **Unused Elastic IPs:** Finds Elastic IPs that are allocated but not associated with any running EC2 server.
*   **Old Snapshots:** Detects EBS snapshots that are older than 30 days.

## 3. Workflow & Automation
1. **AWS EventBridge** triggers the Lambda function automatically every day.
2. **AWS Lambda** (Python/Boto3 script) scans EC2, EBS, EIPs, and Snapshots.
3. If cost leaks are found, a JSON report is generated.
4. The report is permanently stored in an **Amazon S3** bucket for auditing.
5. A real-time email alert is sent to the admin via **AWS SNS**.
6. **Amazon API Gateway** connects the Lambda backend to the Frontend Web Dashboard.
7. A **Premium Dark Mode Dashboard** built with HTML/CSS/JS fetches live data and visualizes the cost leaks via charts.

## 4. AWS Services Used
*   **AWS Lambda:** Core Serverless Compute engine.
*   **Amazon EC2 & EBS:** Target resources being scanned.
*   **Amazon S3:** Object Storage for auditing reports.
*   **Amazon SNS:** Simple Notification Service for email alerts.
*   **Amazon EventBridge:** Cron Scheduling for daily scans.
*   **Amazon API Gateway:** HTTP API to connect frontend dashboard with backend Lambda.
*   **AWS IAM:** Security & Permissions for Lambda execution role.

## 5. Deployment Instructions
1. Create an AWS Lambda function (Python 3.x) and deploy `lambda_function.py`.
2. Create an S3 Bucket and SNS Topic (Email subscription).
3. Set Lambda Environment Variables: `SNS_TOPIC_ARN` & `S3_BUCKET_NAME`.
4. Attach IAM policies: `AmazonEC2ReadOnlyAccess`, `AmazonSNSFullAccess`, `AmazonS3FullAccess`.
5. Set up AWS EventBridge to trigger Lambda daily.
6. Create an API Gateway (HTTP API), link it to Lambda, and configure CORS.
7. Update `script.js` with your API Gateway Invoke URL.
8. Open `dashboard/index.html` via VS Code Live Server.

---
*Developed as an 8th Semester DevOps & FinOps Automation Project.*

# 🎓 DevOps Course Project: Viva Preparation Guide

This guide is specifically designed to help you prepare for your 8th Semester Viva/Presentation. Read through it 2-3 times so you can confidently answer questions in front of the panel.

---

## 1. Project Introduction (What to tell the instructor?)
**Sir/Ma'am**, our project is an **"Automated Cloud Cost Leak Detector"**. 
Often in cloud environments (like AWS), developers spin up virtual machines (EC2) or storage volumes (EBS) and forget to terminate them. The organization continues to pay for these unused resources, which we refer to as a **"Cost Leak"**. 
Our project utilizes DevOps and FinOps techniques to automatically scan these cloud resources, generate a report, display it on a live dashboard, and send real-time email alerts to the administrator.

---

## 2. Project Flow (How does it work?)
Our project operates in 5 key steps:
1. **Automation:** A cron job/timer (EventBridge) is configured to automatically trigger our scanning engine daily.
2. **Scanning:** The scanning engine (AWS Lambda) inspects the entire AWS account to find stopped EC2 instances, unattached EBS volumes, unused Elastic IPs, and old snapshots.
3. **Auditing:** The generated report is permanently saved in Cloud Storage (S3 Bucket) for future auditing and compliance.
4. **Alerting:** If any cost leaks are detected, the system immediately sends an Email alert (via SNS) to the administrator so action can be taken.
5. **Dashboard:** We developed a Web Dashboard that connects to Lambda via API Gateway to fetch real-time data and visualize the cost leaks using dynamic charts.

---

## 3. AWS Components Explained (What we used and Why?)

If the instructor asks *"Why did you use this specific service?"*, here are the answers:

* **AWS Lambda (Compute Engine):**
  * **What it is:** A serverless compute service where we wrote our Python (Boto3) scanning script.
  * **Why we used it:** Because it is "Serverless". We don't have to keep a server running 24/7 just to execute a script once a day. It only runs when triggered, making the cost exactly $0.

* **Amazon S3 (Simple Storage Service):**
  * **What it is:** A highly scalable cloud object storage service (a bucket).
  * **Why we used it:** To safely store our daily JSON reports so we can maintain an audit trail of previous months' cost leaks.

* **Amazon SNS (Simple Notification Service):**
  * **What it is:** A managed pub/sub messaging and alerting service.
  * **Why we used it:** So that the moment Lambda detects a cost leak, it can immediately push an Email notification to the Admin.

* **Amazon EventBridge (CloudWatch Events):**
  * **What it is:** A serverless event bus used for cron-job scheduling.
  * **Why we used it:** To make the project 100% automated. We set a rule to trigger the Lambda function automatically every day.

* **Amazon API Gateway:**
  * **What it is:** A managed service to create and publish APIs.
  * **Why we used it:** To expose our backend Lambda function via a Public URL. Our Frontend Web Dashboard hits this URL to fetch real-time data for the charts.

---

## 4. Step-by-Step Setup (How we built it)
*(For your own understanding and memory)*
1. **Created IAM Role:** First, we configured IAM permissions so Lambda can securely read EC2 states, write to S3, and publish to SNS.
2. **Lambda Code:** We wrote the scanning logic using Python and the Boto3 AWS SDK.
3. **SNS Topic & S3 Bucket:** We created an SNS topic for email alerts and an S3 bucket for storing reports. We passed their names to Lambda via "Environment Variables".
4. **API Gateway:** We connected the Lambda function to an HTTP API Gateway and configured CORS (Cross-Origin Resource Sharing) to allow browser access.
5. **Frontend Dashboard:** We built a dark-mode UI using HTML, CSS, and JS. We used the JavaScript `fetch()` API to call the API Gateway URL and populate the data.

---

## 5. Important Viva Questions & Answers

**Q1: How are you calculating the cost, and is it 100% accurate?**
*Answer:* Sir/Ma'am, we are using "FinOps Baseline Estimations". Querying real-time billing via AWS Pricing APIs is highly complex due to region and instance variations. Therefore, as per industry standards, we hardcoded average baseline costs (e.g., $8/month for an unattached GP3 volume) to provide an estimated monthly waste value.

**Q2: If someone clicks the "Scan" button on the dashboard repeatedly, won't it cross AWS limits?**
*Answer:* The AWS Free Tier provides 1 Million free requests per month for both AWS Lambda and API Gateway. Our project usage is less than 1% of this limit, making the architecture highly cost-effective and completely free for this use case.

**Q3: Why is VS Code Live Server required to run the Dashboard?**
*Answer:* Because AWS API Gateway blocks direct local file access (`file:///`) due to strict CORS security policies. The Live Server spins up a local HTTP environment (like `http://127.0.0.1:5500`), which allows the browser and the API to communicate safely without CORS errors.

**Q4: How does your project relate to "DevOps"?**
*Answer:* In our project, no task is performed manually. The Scanning, Auditing, and Alerting phases are connected through a fully automated pipeline. Automation and continuous monitoring are the core principles of DevOps and FinOps.

**Q5: AWS already has CloudWatch Alarms and Billing Alerts. What is the difference between them and your project?**
*Answer:* Sir/Ma'am, AWS Billing Alerts are "Reactive". They only alert you *after* your bill crosses a certain amount (e.g., $100), but they don't tell you exactly *which* specific unused resource is wasting the money. You have to hunt for it manually.
Our project is "Proactive". Instead of waiting for a high bill, it actively scans the architecture daily and points out the exact culprit (e.g., "Volume vol-0123 is unattached"). It gives precise context, generates an audit report in S3, and shows it on a Dashboard—which standard AWS Alarms do not do by default.

---
**Best of luck for your Presentation! You will rock!** 🚀

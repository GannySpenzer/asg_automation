# EC2 Instance Manager

A sleek web interface to manage your EC2 instances with start, stop, and status check functionality.

## 🚀 Features

- **Check Status**: Get real-time status of your EC2 instance
- **Start Instance**: Start a stopped EC2 instance
- **Stop Instance**: Stop a running EC2 instance
- **Modern UI**: Beautiful gradient design with smooth animations
- **Responsive**: Works on desktop and mobile devices
- **Local Storage**: Remembers your instance ID

## 📁 Files

- `index.html` - Main HTML structure
- `styles.css` - Styling and animations
- `script.js` - Frontend logic and API calls
- `lambda_function.py` - AWS Lambda backend code

## 🛠️ Setup Instructions

### 1. Deploy Lambda Function

1. Go to AWS Lambda Console
2. Create a new function (Python 3.12 runtime)
3. Copy the code from `lambda_function.py`
4. Add the following IAM permissions to the Lambda execution role:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "ec2:DescribeInstances",
           "ec2:StartInstances",
           "ec2:StopInstances"
         ],
         "Resource": "*"
       }
     ]
   }
   ```
5. Enable Function URL:
   - Go to Configuration → Function URL
   - Create function URL
   - Auth type: NONE (for public access)
   - Configure CORS: Allow origin `*`, methods `POST, OPTIONS`
   - Copy the Function URL

### 2. Update Frontend Configuration

1. Open `script.js`
2. Replace `YOUR_LAMBDA_FUNCTION_URL_HERE` with your actual Lambda Function URL
3. Save the file

### 3. Deploy to S3

1. Create an S3 bucket (e.g., `my-ec2-manager`)
2. Enable static website hosting:
   - Go to Properties → Static website hosting
   - Enable it
   - Index document: `index.html`
3. Make bucket public (or use CloudFront):
   - Go to Permissions
   - Uncheck "Block all public access"
   - Add bucket policy:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "PublicReadGetObject",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::my-ec2-manager/*"
       }
     ]
   }
   ```
4. Upload all files:
   ```bash
   aws s3 cp index.html s3://my-ec2-manager/
   aws s3 cp styles.css s3://my-ec2-manager/
   aws s3 cp script.js s3://my-ec2-manager/
   ```

### 4. Access Your Application

Visit your S3 website endpoint:
`http://my-ec2-manager.s3-website-[region].amazonaws.com`

## 🎯 Usage

1. Enter your EC2 Instance ID (e.g., `i-0123456789abcdef0`)
2. Click **Check Status** to see the current state
3. Click **Start Instance** to start a stopped instance
4. Click **Stop Instance** to stop a running instance

## 🔒 Security Notes

- The Lambda function URL is public but requires valid instance IDs
- Consider adding authentication for production use
- Restrict Lambda IAM permissions to specific instances if needed
- Use CloudFront with S3 for better security and performance

## 🎨 Customization

- Modify `styles.css` to change colors and design
- Update `script.js` to add more features
- Extend `lambda_function.py` to support more EC2 operations

## 📝 Lambda Function Response Format

```json
{
  "message": "Instance is running",
  "statusCode": 200,
  "state": "running"
}
```

## 🐛 Troubleshooting

- **CORS errors**: Ensure Lambda Function URL has CORS configured
- **403 errors**: Check Lambda IAM permissions
- **Instance not found**: Verify instance ID and region
- **No response**: Check Lambda Function URL in script.js

## 📄 License

Free to use and modify for your projects!

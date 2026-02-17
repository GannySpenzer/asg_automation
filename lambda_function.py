import json
import boto3
from botocore.exceptions import ClientError

# Initialize EC2 client
ec2 = boto3.client('ec2')

def lambda_handler(event, context):
    """
    Lambda function to manage EC2 instances (start, stop, status)
    Expects JSON body with: { "action": "start|stop|status", "instanceId": "i-xxxxx" }
    """
    
    # Set CORS headers
    headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    }
    
    # Handle OPTIONS request for CORS preflight
    if event.get('requestContext', {}).get('http', {}).get('method') == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': headers,
            'body': json.dumps({'message': 'OK'})
        }
    
    try:
        # Parse request body
        if isinstance(event.get('body'), str):
            body = json.loads(event['body'])
        else:
            body = event.get('body', {})
        
        action = body.get('action', '').lower()
        instance_id = body.get('instanceId', '').strip()
        
        # Validate inputs
        if not action:
            return create_response(400, 'Missing action parameter', headers)
        
        if not instance_id:
            return create_response(400, 'Missing instanceId parameter', headers)
        
        if not instance_id.startswith('i-'):
            return create_response(400, 'Invalid instance ID format', headers)
        
        # Route to appropriate action
        if action == 'status':
            return get_instance_status(instance_id, headers)
        elif action == 'start':
            return start_instance(instance_id, headers)
        elif action == 'stop':
            return stop_instance(instance_id, headers)
        else:
            return create_response(400, f'Invalid action: {action}. Use start, stop, or status', headers)
    
    except json.JSONDecodeError:
        return create_response(400, 'Invalid JSON in request body', headers)
    except Exception as e:
        print(f"Error: {str(e)}")
        return create_response(500, f'Internal server error: {str(e)}', headers)


def get_instance_status(instance_id, headers):
    """Get the current status of an EC2 instance"""
    try:
        response = ec2.describe_instances(InstanceIds=[instance_id])
        
        if not response['Reservations']:
            return create_response(404, 'Instance not found', headers)
        
        instance = response['Reservations'][0]['Instances'][0]
        state = instance['State']['Name']
        
        return create_response(200, f'Instance is {state}', headers, {'state': state})
    
    except ClientError as e:
        error_code = e.response['Error']['Code']
        if error_code == 'InvalidInstanceID.NotFound':
            return create_response(404, 'Instance not found', headers)
        elif error_code == 'InvalidInstanceID.Malformed':
            return create_response(400, 'Malformed instance ID', headers)
        else:
            return create_response(500, f'AWS Error: {e.response["Error"]["Message"]}', headers)


def start_instance(instance_id, headers):
    """Start an EC2 instance"""
    try:
        # Check current state first
        status_response = ec2.describe_instances(InstanceIds=[instance_id])
        if not status_response['Reservations']:
            return create_response(404, 'Instance not found', headers)
        
        current_state = status_response['Reservations'][0]['Instances'][0]['State']['Name']
        
        if current_state == 'running':
            return create_response(200, 'Instance is already running', headers, {'state': 'running'})
        
        # Start the instance
        response = ec2.start_instances(InstanceIds=[instance_id])
        
        current_state = response['StartingInstances'][0]['CurrentState']['Name']
        
        return create_response(200, f'Instance start initiated. Current state: {current_state}', headers, {'state': current_state})
    
    except ClientError as e:
        error_code = e.response['Error']['Code']
        if error_code == 'InvalidInstanceID.NotFound':
            return create_response(404, 'Instance not found', headers)
        elif error_code == 'IncorrectInstanceState':
            return create_response(400, 'Instance is in an incorrect state for this operation', headers)
        else:
            return create_response(500, f'AWS Error: {e.response["Error"]["Message"]}', headers)


def stop_instance(instance_id, headers):
    """Stop an EC2 instance"""
    try:
        # Check current state first
        status_response = ec2.describe_instances(InstanceIds=[instance_id])
        if not status_response['Reservations']:
            return create_response(404, 'Instance not found', headers)
        
        current_state = status_response['Reservations'][0]['Instances'][0]['State']['Name']
        
        if current_state == 'stopped':
            return create_response(200, 'Instance is already stopped', headers, {'state': 'stopped'})
        
        # Stop the instance
        response = ec2.stop_instances(InstanceIds=[instance_id])
        
        current_state = response['StoppingInstances'][0]['CurrentState']['Name']
        
        return create_response(200, f'Instance stop initiated. Current state: {current_state}', headers, {'state': current_state})
    
    except ClientError as e:
        error_code = e.response['Error']['Code']
        if error_code == 'InvalidInstanceID.NotFound':
            return create_response(404, 'Instance not found', headers)
        elif error_code == 'IncorrectInstanceState':
            return create_response(400, 'Instance is in an incorrect state for this operation', headers)
        else:
            return create_response(500, f'AWS Error: {e.response["Error"]["Message"]}', headers)


def create_response(status_code, message, headers, additional_data=None):
    """Create a standardized response"""
    body = {
        'message': message,
        'statusCode': status_code
    }
    
    if additional_data:
        body.update(additional_data)
    
    return {
        'statusCode': status_code,
        'headers': headers,
        'body': json.dumps(body)
    }

import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

const sns = new SNSClient({ region: process.env.REGION ?? 'eu-central-1' });

export async function sendSms(phoneNumber: string, message: string): Promise<void> {
  // Asigura-te ca numarul are prefix international (+40...)
  await sns.send(new PublishCommand({
    PhoneNumber: phoneNumber,
    Message: message,
    MessageAttributes: {
      'AWS.SNS.SMS.SMSType': {
        DataType: 'String',
        StringValue: 'Transactional',
      },
    },
  }));
}

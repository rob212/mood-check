import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { beforeAll, describe, it } from 'vitest'
import { MoodcheckWebStack } from '../lib/web-stack.ts'

describe('MoodcheckWebStack', () => {
  let template: Template

  beforeAll(() => {
    const app = new App()
    const stack = new MoodcheckWebStack(app, 'TestWebStack')
    template = Template.fromStack(stack)
  })

  it('blocks all public access on the site bucket', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    })
  })

  it('denies any request to the site bucket that is not over HTTPS', () => {
    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Deny',
            Action: 's3:*',
            Principal: { AWS: '*' },
            Condition: { Bool: { 'aws:SecureTransport': 'false' } },
          }),
        ]),
      },
    })
  })

  it('lets only this CloudFront distribution read objects from the bucket', () => {
    template.resourceCountIs('AWS::CloudFront::Distribution', 1)
    const [distributionId] = Object.keys(
      template.findResources('AWS::CloudFront::Distribution'),
    )

    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Allow',
            Action: 's3:GetObject',
            Principal: { Service: 'cloudfront.amazonaws.com' },
            Condition: {
              StringEquals: {
                'AWS:SourceArn': {
                  'Fn::Join': ['', Match.arrayWith([{ Ref: distributionId }])],
                },
              },
            },
          }),
        ]),
      },
    })
  })
})

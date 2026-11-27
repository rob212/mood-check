import { App, Tags } from 'aws-cdk-lib'
import { MoodcheckWebStack } from '../lib/web-stack.ts'

const app = new App()
Tags.of(app).add('project', 'moodcheck')

new MoodcheckWebStack(app, 'MoodcheckWebStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'eu-west-2' },
})

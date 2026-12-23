// The model behind the coach in production: Claude through Amazon Bedrock's
// EU inference profile (ADR-005, section 1), with Anthropic's SDK for
// Bedrock. The gateway's core sees only the CoachModel interface.
import { AnthropicBedrock } from '@anthropic-ai/bedrock-sdk';
import type { CoachModel } from '@teoriproffs/coach';

/** The source region of the calls: Paris, close to the API on Scaleway (ADR-005, section 1). */
export const bedrockRegion = 'eu-west-3';

export interface BedrockOptions {
  /**
   * The access key of the gateway's IAM user, which may only call the
   * pilot's model through the EU profile. The keys are secret environment
   * variables of the container (ADR-005, section 6).
   */
  accessKeyId: string;
  secretAccessKey: string;
  /** The source region. The default is Paris. */
  region?: string;
  /** Replaces the network in the tests, which replay recorded responses. */
  fetch?: typeof fetch;
}

/**
 * The coach model on Bedrock. Each question is one streamed call to the
 * profile that the model settings name. A call that the gateway aborts
 * ends at once. The SDK tries a failed call once more, and the gateway's
 * time limit bounds the wait (SWR-AI-008).
 */
export function bedrockModel(options: BedrockOptions): CoachModel {
  const client = new AnthropicBedrock({
    awsAccessKey: options.accessKeyId,
    awsSecretKey: options.secretAccessKey,
    awsRegion: options.region ?? bedrockRegion,
    // Signs with the IAM user's keys, and never with a Bedrock API key from the environment.
    apiKey: null,
    maxRetries: 1,
    ...(options.fetch === undefined ? {} : { fetch: options.fetch }),
  });
  return {
    async stream(params, signal) {
      return client.messages.create(params, { signal });
    },
  };
}

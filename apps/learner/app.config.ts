// The app's configuration. app.json holds what every build shares, and this
// file adds what depends on the server that a build talks to: the address of
// the API, and the updates over the air that a build with an https address
// loads from the API (ADR-010, SWR-APP-136). The app applies only updates
// that are signed with the business owner's key, whose certificate it holds
// (SWR-APP-143).
import type { ConfigContext, ExpoConfig } from 'expo/config';

/** The key ID and algorithm with which `pnpm admin update-publish` signs each update. */
export const codeSigningMetadata = { keyid: 'main', alg: 'rsa-v1_5-sha256' } as const;

/** The certificate of the business owner's code signing key. The key stays outside the repository. */
export const codeSigningCertificate = './certs/code-signing-certificate.pem';

/** The environment variables that the configuration reads. */
export interface ConfigEnvironment {
  /** The address of the API, such as https://api.example.org. */
  TEORIPROFFS_API_URL?: string;
  /** The name of EAS Build's profile, which EAS sets while it builds. */
  EAS_BUILD_PROFILE?: string;
  EXPO_PUBLIC_CONTROLLER_NAME?: string;
  EXPO_PUBLIC_CONTROLLER_EMAIL?: string;
}

function given(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === '' ? undefined : trimmed;
}

/**
 * The API's origin, such as https://api.example.org. A trailing slash would
 * change the fingerprint of the configuration, and with it the runtime
 * version that the updates must match.
 */
function origin(value: string | undefined): string | undefined {
  const address = given(value);
  return address !== undefined && URL.canParse(address) ? new URL(address).origin : address;
}

/**
 * The configuration for an environment. Without an address, the app works
 * without an account and loads no updates. An http address is for an API
 * that a developer runs in the local network, so the app loads no updates
 * from it. With an https address, the app loads its updates from the API.
 * The pilot's build needs one, because an APK without updates could never
 * receive a fix, and such a build must name the controller in the privacy
 * notice.
 */
export function appConfig(config: ExpoConfig, env: ConfigEnvironment): ExpoConfig {
  const apiUrl = origin(env.TEORIPROFFS_API_URL);
  const secure = apiUrl !== undefined && /^https:\/\/[^\s/?#]+/i.test(apiUrl);
  if (env.EAS_BUILD_PROFILE !== undefined && !secure) {
    throw new Error(
      'A build with EAS needs TEORIPROFFS_API_URL with the https address of the API.',
    );
  }
  if (
    secure &&
    (given(env.EXPO_PUBLIC_CONTROLLER_NAME) === undefined ||
      given(env.EXPO_PUBLIC_CONTROLLER_EMAIL) === undefined)
  ) {
    throw new Error(
      'An app that uses the API over https needs EXPO_PUBLIC_CONTROLLER_NAME and EXPO_PUBLIC_CONTROLLER_EMAIL.',
    );
  }
  return {
    ...config,
    extra: { ...config.extra, ...(apiUrl === undefined ? {} : { apiUrl }) },
    updates: secure
      ? {
          enabled: true,
          url: new URL('/api/updates/manifest', apiUrl).href,
          // expo-updates never checks on its own. The app asks at each start
          // and downloads a new version only with the learner's consent
          // (src/updates/UpdatesProvider.tsx, D-125).
          checkAutomatically: 'NEVER',
          codeSigningCertificate,
          codeSigningMetadata,
        }
      : { enabled: false },
  };
}

export default function configure({ config }: ConfigContext): ExpoConfig {
  const variables: unknown = process.env;
  const read = (name: keyof ConfigEnvironment): string | undefined => {
    const value: unknown =
      typeof variables === 'object' && variables !== null
        ? Reflect.get(variables, name)
        : undefined;
    return typeof value === 'string' ? value : undefined;
  };
  return appConfig(
    { name: 'Teoriproffs', slug: 'teoriproffs', ...config },
    {
      TEORIPROFFS_API_URL: read('TEORIPROFFS_API_URL'),
      EAS_BUILD_PROFILE: read('EAS_BUILD_PROFILE'),
      EXPO_PUBLIC_CONTROLLER_NAME: read('EXPO_PUBLIC_CONTROLLER_NAME'),
      EXPO_PUBLIC_CONTROLLER_EMAIL: read('EXPO_PUBLIC_CONTROLLER_EMAIL'),
    },
  );
}

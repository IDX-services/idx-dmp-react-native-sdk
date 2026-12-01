import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import type { AdTargetingData } from 'react-native-idx-dmp-sdk';

interface IExampleQa {
  env: string;
  appVersion: string;
  eventApi?: string;
  readSdkLog: () => Promise<string[]>;
  requestAtt: () => Promise<string>;
  requestLocation: () => Promise<string>;
  permissionStatus: () => Promise<string>;
}

const ExampleQa: IExampleQa | undefined = NativeModules.ExampleQa;

export const env: 'dev' | 'prod' = ExampleQa?.env === 'dev' ? 'dev' : 'prod';
export const isDev = env === 'dev';
export const appVersion = ExampleQa?.appVersion ?? '?';
const eventApi =
  typeof ExampleQa?.eventApi === 'string' ? ExampleQa.eventApi.trim() : '';
export const serverConfigured = eventApi !== '';

const FINE_LOCATION = 'android.permission.ACCESS_FINE_LOCATION' as const;

export const SDK_LOG_MARKER = '[DMP monitoring';
export const TEST_CODE_LIFETIME_MS = 2 * 86_400_000;

export interface ServerAudience {
  audienceCode: string;
  revision?: number | null;
  expireTs: number;
}

function audiencesUrl(dmpId: string): string {
  const id = dmpId.trim();
  if (!id) {
    throw new Error('no valid dmpId');
  }
  return `${eventApi}/user-audiences/${encodeURIComponent(id)}`;
}

export async function fetchServerList(
  dmpId: string
): Promise<ServerAudience[]> {
  if (!serverConfigured) {
    throw new Error('no server address in this build');
  }
  const response = await fetch(audiencesUrl(dmpId));
  if (response.status !== 200) {
    throw new Error(`HTTP ${response.status}`);
  }
  const json = await response.json();
  const items: unknown[] = Array.isArray(json?.audiences) ? json.audiences : [];
  return items.flatMap((item) => {
    const audience = item as Partial<ServerAudience>;
    return typeof audience.audienceCode === 'string' &&
      typeof audience.expireTs === 'number'
      ? [
          {
            audienceCode: audience.audienceCode,
            revision: audience.revision ?? null,
            expireTs: audience.expireTs,
          },
        ]
      : [];
  });
}

export async function addTestServerAudience(
  code: string,
  dmpId: string
): Promise<ServerAudience[]> {
  const current = await fetchServerList(dmpId);
  const audiences = current
    .filter((audience) => audience.audienceCode !== code)
    .concat({
      audienceCode: code,
      revision: 0,
      expireTs: Date.now() + TEST_CODE_LIFETIME_MS,
    })
    .map(({ audienceCode, revision, expireTs }) =>
      revision == null
        ? { audienceCode, expireTs }
        : { audienceCode, revision, expireTs }
    );
  const response = await fetch(audiencesUrl(dmpId), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: dmpId, audiences }),
  });
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`HTTP ${response.status}`);
  }
  return fetchServerList(dmpId);
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export function describeAudience(audience: ServerAudience): string {
  const d = new Date(audience.expireTs);
  const expiry = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${audience.audienceCode} · rev ${
    audience.revision ?? '—'
  } · expires ${expiry}`;
}

export function describeTargeting(targeting: AdTargetingData): string {
  return Object.keys(targeting)
    .sort()
    .map((key) => {
      const value = targeting[key] ?? '';
      return `${key}=${Array.isArray(value) ? value.join(',') : value}`;
    })
    .join(', ');
}

export async function readSdkLog(): Promise<string[]> {
  if (!ExampleQa) {
    throw new Error('the ExampleQa native module is missing');
  }
  return ExampleQa.readSdkLog();
}

export function shortenLogLine(line: string): string {
  const start = line.indexOf(SDK_LOG_MARKER);
  const end = start < 0 ? -1 : line.indexOf(']: ', start);
  if (start < 0 || end < 0) {
    return line;
  }
  return `${line.slice(0, start).trim()} ${line.slice(end + 3)}`.trim();
}

export async function requestAtt(): Promise<string> {
  return ExampleQa ? ExampleQa.requestAtt() : 'unavailable';
}

export async function requestLocation(): Promise<string> {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(FINE_LOCATION);
    return result === PermissionsAndroid.RESULTS.GRANTED
      ? 'granted'
      : 'not granted';
  }
  return ExampleQa ? ExampleQa.requestLocation() : 'unavailable';
}

export async function permissionStatus(): Promise<string> {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.check(FINE_LOCATION);
    return `Location: ${granted ? 'granted' : 'not granted'}`;
  }
  return ExampleQa ? ExampleQa.permissionStatus() : 'unavailable';
}

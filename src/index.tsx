import { NativeModules, Platform } from 'react-native';

interface IEventParams {
  url: string;
  title: string;
  domain: string;
  author: string;
  category: string;
  description: string;
  tags: string;
}

interface WebViewSdkMessageData {
  userId?: string;
  definitionIdsAsString?: string;
}

interface WebViewSdkNativeEvent {
  nativeEvent: { data: string };
}

interface IAdRequestParams {
  userId: string;
  definitionIds: string;
}

export interface AdTargetingData {
  [key: string]: string | string[];
  dxseg: string[];
  dxu: string;
  permutive: string;
}

interface ISdkMetaData {
  sdkName: string;
  sdkVer: string | number;
  appName: string;
  appVer: string | number;
}

interface IIdxDmpSdk {
  initSdk: (
    providerId: string,
    appName: string,
    appVersion: string
  ) => Promise<boolean>;
  sendEvent: (data: IEventParams) => Promise<boolean>;
  getDefinitionIds: () => Promise<string>;
  getUserId: () => Promise<string>;
  resetUserState: () => Promise<void>;
  getIdfa: () => Promise<string | null>;
}

const LINKING_ERROR =
  `The package 'react-native-idx-dmp-sdk' doesn't seem to be linked. Make sure: \n\n` +
  Platform.select({ ios: "- You have run 'pod install'\n", default: '' }) +
  '- You rebuilt the app after installing the package\n' +
  '- You are not using Expo Go\n';

function getAdRequestData(params: IAdRequestParams): AdTargetingData {
  const { userId = '', definitionIds = '' } = params;
  return {
    dxseg: definitionIds ? definitionIds.split(',') : [],
    dxu: userId,
    permutive: userId,
  };
}

const SDK_VERSION = '2.5.1';

const IdxDmpSdk: IIdxDmpSdk = NativeModules.IdxDmpSdk
  ? NativeModules.IdxDmpSdk
  : new Proxy(
      {},
      {
        get() {
          throw new Error(LINKING_ERROR);
        },
      }
    );

export function initSdk(
  providerId: string,
  appName: string,
  appVersion: string
): Promise<boolean> {
  return IdxDmpSdk.initSdk(
    providerId,
    `REACT-NATIVE CORE v${SDK_VERSION} for APP: ${appName}`,
    appVersion
  );
}

export function sendEvent(
  partialParams: Partial<IEventParams>
): Promise<boolean> {
  const {
    url = '',
    title = '',
    domain = '',
    author = '',
    category = '',
    description = '',
    tags = '',
  } = partialParams;

  const params: IEventParams = {
    url,
    title,
    domain,
    author,
    category,
    description,
    tags,
  };

  return IdxDmpSdk.sendEvent(params);
}

export function getDefinitionIds(): Promise<string> {
  return IdxDmpSdk.getDefinitionIds();
}

export function getUserId(): Promise<string> {
  return IdxDmpSdk.getUserId() ?? '';
}

export function resetUserState(): Promise<void> {
  return IdxDmpSdk.resetUserState();
}

export function getIdfa(): Promise<string | null> {
  return IdxDmpSdk.getIdfa();
}

export async function getCustomAdTargeting(): Promise<AdTargetingData> {
  try {
    const userId = await getUserId();
    const definitionIds = await getDefinitionIds();

    return getAdRequestData({ userId, definitionIds });
  } catch {
    return getAdRequestData({ userId: '', definitionIds: '' });
  }
}

export class DMPWebViewConnector {
  private userId = '';
  private definitionIds = '';
  private idfa = '';
  private idfaType = '';
  private _idfaResolved = false;
  private _onReady?: (sdkMetaData: string) => void;

  constructor(private appName: string, private appVersion: string) {
    getIdfa()
      .then((id) => {
        if (id) {
          this.idfa = id.replace(/"/g, '');
          this.idfaType = Platform.OS === 'ios' ? 'ios' : 'android';
        }
      })
      .catch(() => {})
      .finally(() => {
        this._idfaResolved = true;
        this._onReady?.(this.getSdkMetaData());
      });
  }

  onReady = (callback: (sdkMetaData: string) => void): void => {
    if (this._idfaResolved) {
      callback(this.getSdkMetaData());
    } else {
      this._onReady = callback;
    }
  };

  handleMessage = (value: WebViewSdkNativeEvent): void => {
    try {
      const parsedData: WebViewSdkMessageData = JSON.parse(
        value?.nativeEvent?.data
      );
      this.userId = parsedData?.userId ?? '';
      this.definitionIds = parsedData?.definitionIdsAsString ?? '';
    } catch {}
  };

  getUserId = (): string => {
    return this.userId ?? '';
  };

  getDefinitionIds = (): string => {
    return this.definitionIds ?? '';
  };

  getCustomAdTargeting = (): AdTargetingData => {
    const { userId = '', definitionIds = '' } = this;
    return getAdRequestData({ userId, definitionIds });
  };

  getSdkMetaData = (): string => {
    const result: ISdkMetaData = {
      sdkName: 'REACT-NATIVE DMP WEB CONNECTOR SDK',
      sdkVer: SDK_VERSION,
      appName: this.appName,
      appVer: this.appVersion,
    };

    const properties: Record<string, unknown> = { sdkMetaData: result };
    if (this.idfa) {
      properties.idfa = this.idfa;
      properties.idfaType = this.idfaType;
    }

    return `window.dmpsdk = ${JSON.stringify({ properties })}`;
  };
}

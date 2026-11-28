import * as React from 'react';
import { NativeModules } from 'react-native';
import { getUserId, initSdk } from 'react-native-idx-dmp-sdk';
import { appVersion } from './qa';

const DEFAULT_PROVIDER_ID = '13b1d22f-da5e-462c-9759-6c16a9c1a5dc';

export interface Session {
  savedProviderId: string;
  status: string;
  initializing: boolean;
  initialized: boolean;
  dmpId: string;
  revision: number;
  initSdk: (providerId: string) => void;
  notifyChanged: () => void;
}

export function useSession(): Session {
  const savedProviderId: string =
    NativeModules.ExampleQa?.savedProviderId || DEFAULT_PROVIDER_ID;
  const [status, setStatus] = React.useState('Not initialized');
  const [initializing, setInitializing] = React.useState(false);
  const [initializedProviderId, setInitializedProviderId] = React.useState<
    string | null
  >(null);
  const [dmpId, setDmpId] = React.useState('');
  const [revision, setRevision] = React.useState(0);
  const initialized = initializedProviderId !== null;

  const notifyChanged = React.useCallback(
    () => setRevision((value) => value + 1),
    []
  );

  React.useEffect(() => {
    if (!initialized) {
      return;
    }
    getUserId()
      .then((id) => setDmpId(id ?? ''))
      .catch(() => setDmpId(''));
  }, [initialized, revision]);

  const start = React.useCallback(
    (rawProviderId: string) => {
      const providerId = rawProviderId.trim();
      if (!providerId) {
        setStatus('Init failed: provider id is empty');
        return;
      }
      if (initializing) {
        return;
      }
      if (providerId === initializedProviderId) {
        setStatus('Ready (already initialized)');
        return;
      }
      NativeModules.ExampleQa?.saveProviderId(providerId);
      setInitializing(true);
      setStatus('Initializing…');
      initSdk(providerId, 'DMP RN', appVersion)
        .then((ready) => {
          setInitializedProviderId(providerId);
          setStatus(ready ? 'Ready' : 'Init failed: the SDK did not start');
        })
        .catch((error) => {
          setInitializedProviderId(providerId);
          setStatus(`Init failed: ${error?.message ?? String(error)}`);
        })
        .finally(() => {
          setInitializing(false);
          notifyChanged();
        });
    },
    [initializing, initializedProviderId, notifyChanged]
  );

  return {
    savedProviderId,
    status,
    initializing,
    initialized,
    dmpId,
    revision,
    initSdk: start,
    notifyChanged,
  };
}

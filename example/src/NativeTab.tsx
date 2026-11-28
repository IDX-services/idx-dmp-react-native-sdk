import * as React from 'react';
import { AppState, Platform } from 'react-native';
import {
  getCustomAdTargeting,
  getDefinitionIds,
  getIdfa,
  getUserId,
  resetUserState,
  sendEvent,
  type AdTargetingData,
} from 'react-native-idx-dmp-sdk';
import { BannerAdSize, GAMBannerAd } from 'react-native-google-mobile-ads';
import { Button, Field, Label, Row, Screen, Section } from './ui';
import type { Session } from './session';
import {
  appVersion,
  describeTargeting,
  env,
  permissionStatus,
  requestAtt,
  requestLocation,
} from './qa';

const BANNER_UNIT_ID = '/6499/example/banner';
const REFRESH_AFTER_MS = [1500, 4000, 8000];

const defaultPage = {
  url: 'https://www.ynet.co.il/blog/123',
  title: 'IDX News Site - IDX',
  domain: 'https://www.ynet.co.il',
  author: 'IDX',
  category: 'frogi',
  description: 'Description text',
  tags: 'tag1,tag2,tag3',
};
type PageField = keyof typeof defaultPage;
const pageFields = Object.keys(defaultPage) as PageField[];

export function NativeTab({ session }: { session: Session }) {
  const [providerId, setProviderId] = React.useState(session.savedProviderId);
  const [page, setPage] = React.useState(defaultPage);
  const [pageViewText, setPageViewText] = React.useState('');
  const [result, setResult] = React.useState('');
  const [adText, setAdText] = React.useState('');
  const [ad, setAd] = React.useState<{
    key: number;
    targeting: AdTargetingData;
  } | null>(null);
  const [permissions, setPermissions] = React.useState('');
  const pageViewCount = React.useRef(0);

  const showResult = React.useCallback(async () => {
    if (!session.initialized) {
      setResult('dmpId (dxu): —\nFinal list: —\ndxseg: —');
      return;
    }
    try {
      const [dmpId, ids, targeting, idfa] = await Promise.all([
        getUserId(),
        getDefinitionIds(),
        getCustomAdTargeting(),
        getIdfa().catch(() => null),
      ]);
      const dxseg = targeting.dxseg.join(',');
      setResult(
        [
          `dmpId (dxu): ${dmpId || '—'}`,
          'ts: — (not in the RN API)',
          `Final list: ${ids || '—'}`,
          `dxseg: ${dxseg || '—'}`,
          `Advertising id: ${
            idfa ? `${idfa.replace(/"/g, '')} (${Platform.OS})` : 'none'
          }`,
        ].join('\n')
      );
    } catch (error) {
      setResult(`Result failed: ${String(error)}`);
    }
  }, [session.initialized]);

  const refreshSoon = React.useCallback(() => {
    showResult();
    REFRESH_AFTER_MS.forEach((delay) =>
      setTimeout(() => {
        showResult();
        session.notifyChanged();
      }, delay)
    );
  }, [showResult, session]);

  const showPermissions = React.useCallback(() => {
    permissionStatus()
      .then(setPermissions)
      .catch((error) => setPermissions(String(error)));
  }, []);

  React.useEffect(() => {
    showResult();
  }, [showResult, session.revision]);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        showPermissions();
      }
    });
    return () => subscription.remove();
  }, [showPermissions]);

  React.useEffect(() => {
    showPermissions();
  }, [showPermissions, session.revision]);

  const requireSdk = (): boolean => {
    if (!session.initialized) {
      setPageViewText('Init the SDK first');
    }
    return session.initialized;
  };

  const sendPageView = () => {
    if (!requireSdk()) {
      return;
    }
    pageViewCount.current += 1;
    const number = pageViewCount.current;
    setPageViewText(`Page view #${number} sending…`);
    sendEvent(page)
      .then((sent) =>
        setPageViewText(
          sent === false
            ? `Page view #${number} failed: not sent`
            : `Page view #${number} sent`
        )
      )
      .catch((error) =>
        setPageViewText(
          `Page view #${number} failed: ${error?.message ?? String(error)}`
        )
      )
      .finally(refreshSoon);
  };

  const resetUser = () => {
    if (!requireSdk()) {
      return;
    }
    resetUserState()
      .catch(() => undefined)
      .finally(() => {
        setPageViewText('Reset requested');
        refreshSoon();
      });
  };

  const loadAd = async () => {
    if (!requireSdk()) {
      return;
    }
    const targeting = await getCustomAdTargeting();
    setAdText(`Targeting sent: ${describeTargeting(targeting)}`);
    setAd({ key: Date.now(), targeting });
  };

  return (
    <Screen>
      <Label bold>{`DMP RN · env ${env} · app ${appVersion}`}</Label>
      <Section title="Provider">
        <Field
          placeholder="Provider id"
          value={providerId}
          onChangeText={setProviderId}
        />
        <Row>
          <Button
            title="Init SDK"
            disabled={session.initializing}
            onPress={() => session.initSdk(providerId)}
          />
        </Row>
        <Label bold>{`Status: ${session.status}`}</Label>
      </Section>
      <Section title="Page view">
        <Row>
          <Button title="Send page view" onPress={sendPageView} />
          <Button title="Reset user" danger onPress={resetUser} />
        </Row>
        {pageViewText ? <Label>{pageViewText}</Label> : null}
      </Section>
      <Section title="Result">
        <Row>
          <Button title="Refresh" onPress={showResult} />
        </Row>
        <Label mono>{result}</Label>
      </Section>
      <Section title="Page properties">
        {pageFields.map((field) => (
          <Field
            key={field}
            placeholder={field}
            value={page[field]}
            onChangeText={(value) =>
              setPage((previous) => ({ ...previous, [field]: value }))
            }
          />
        ))}
      </Section>
      <Section title="Ad request">
        <Row>
          <Button title="Load ad" onPress={loadAd} />
        </Row>
        {adText ? <Label mono>{adText}</Label> : null}
        {ad ? (
          <GAMBannerAd
            key={ad.key}
            unitId={BANNER_UNIT_ID}
            sizes={[BannerAdSize.BANNER]}
            requestOptions={{ customTargeting: ad.targeting }}
            onAdFailedToLoad={(error) =>
              setAdText((text) => `${text}\nAd failed: ${error.message}`)
            }
          />
        ) : null}
      </Section>
      <Section title="Permissions">
        <Row>
          {Platform.OS === 'ios' ? (
            <Button
              title="Request ATT"
              onPress={() =>
                requestAtt().finally(() => {
                  showPermissions();
                  showResult();
                })
              }
            />
          ) : null}
          <Button
            title="Request location"
            onPress={() => requestLocation().finally(showPermissions)}
          />
        </Row>
        <Label>{permissions}</Label>
      </Section>
    </Screen>
  );
}

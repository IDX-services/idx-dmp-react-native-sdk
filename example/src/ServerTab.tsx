import * as React from 'react';
import { Alert } from 'react-native';
import { Button, Field, Label, Row, Screen, Section } from './ui';
import type { Session } from './session';
import {
  addTestServerAudience,
  describeAudience,
  fetchServerList,
  isDev,
  serverConfigured,
  type ServerAudience,
} from './qa';

const DEFAULT_TEST_CODE = 'L4d0F3xX';
const NOT_CONFIGURED =
  'Not configured in this build: the server address comes from the QA build.';

function describeList(audiences: ServerAudience[]): string {
  return audiences.length === 0
    ? 'Server list: empty'
    : ['Server list:', ...audiences.map(describeAudience)].join('\n');
}

export function ServerTab({ session }: { session: Session }) {
  const [dmpId, setDmpId] = React.useState(session.dmpId);
  const [code, setCode] = React.useState(DEFAULT_TEST_CODE);
  const [text, setText] = React.useState('');
  const shownDmpId = React.useRef(session.dmpId);

  React.useEffect(() => {
    setDmpId((field) =>
      field === '' || field === shownDmpId.current ? session.dmpId : field
    );
    shownDmpId.current = session.dmpId;
  }, [session.dmpId]);

  const run = (request: Promise<ServerAudience[]>) => {
    request
      .then((audiences) => setText(describeList(audiences)))
      .catch((error) =>
        setText(`Server list failed: ${error?.message ?? String(error)}`)
      );
  };

  const fetchList = () => {
    setText('Fetching…');
    run(fetchServerList(dmpId));
  };

  const confirmAdd = () => {
    const id = dmpId.trim();
    const audienceCode = code.trim();
    if (!id || !audienceCode) {
      setText('Needs a dmpId and an audience code');
      return;
    }
    Alert.alert(
      'Add test server audience',
      `Writes to dev: adds ${audienceCode} to ${id}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          style: 'destructive',
          onPress: () => {
            setText(`Adding ${audienceCode}…`);
            run(addTestServerAudience(audienceCode, id));
          },
        },
      ]
    );
  };

  if (!serverConfigured) {
    return (
      <Screen>
        <Section title="Server-side audiences">
          <Label>{NOT_CONFIGURED}</Label>
        </Section>
      </Screen>
    );
  }

  return (
    <Screen>
      <Section title="Server-side audiences">
        <Label>
          What the BE stores for a dmpId (/user-audiences). The SDK GETs it on
          init and before every page view, and PUTs new local matches.
        </Label>
        <Field placeholder="dmpId" value={dmpId} onChangeText={setDmpId} />
        <Row>
          <Button title="Fetch server list" onPress={fetchList} />
        </Row>
        {text ? <Label mono>{text}</Label> : null}
      </Section>
      {isDev ? (
        <Section title="Simulate a server-side audience (dev)">
          <Label>
            Adds the code to this dmpId's list on the BE. The next page view's
            GET picks it up.
          </Label>
          <Field
            placeholder="audience code"
            value={code}
            onChangeText={setCode}
          />
          <Row>
            <Button title="Add test server audience" onPress={confirmAdd} />
          </Row>
        </Section>
      ) : null}
    </Screen>
  );
}

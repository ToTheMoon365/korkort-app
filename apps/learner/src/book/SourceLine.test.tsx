// The sources of a paragraph of a lesson (C35, SWR-APP-186, D-160), the
// automated part of TC-APP-145. The system test case reads the line with
// TalkBack and taps each section on a device.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { Provision, SourceReference } from '@teoriproffs/content-schema';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { SourceLine, sourceGroups } from './SourceLine';

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

const regulation = {
  name: 'Föreskrifter nr 121 från Förenta nationernas ekonomiska kommission för Europa (Unece)',
  number: 'EUT L 5, 8.1.2016, s. 9',
};
const ordinance = { name: 'Trafikförordningen', number: '1998:1276' };

function provision(source: SourceReference, id: string, short?: string): Provision {
  return {
    kind: 'provision',
    id,
    package: 'test',
    ...source,
    ...(short === undefined ? {} : { short }),
    wording: 'The wording.',
    source: 'https://example.org/provision',
    retrieved: '2026-12-01',
  };
}

const table = { ...regulation, section: 'tabellen' };
const point = { ...regulation, section: 'punkt 5.4' };
const rule = { ...ordinance, section: '3 kap. 18 §' };
const provisions = [
  provision(table, 'unece-table', 'Unece 121'),
  provision(point, 'unece-5-4', 'Unece 121'),
  provision(rule, 'tf-3-18'),
];

describe('the sources of a paragraph (SWR-APP-186)', () => {
  it('TC-APP-145 names each source once, by its short name, with its sections in the order cited', () => {
    expect(
      sourceGroups([table, rule, point], provisions).map((group) => ({
        name: group.name,
        sections: group.sections.map((section) => section.source.section),
      })),
    ).toEqual([
      { name: 'Unece 121', sections: ['tabellen', 'punkt 5.4'] },
      { name: 'Trafikförordningen', sections: ['3 kap. 18 §'] },
    ]);
  });

  it('TC-APP-145 makes each section a link that opens its provision, which screen readers hear in full', async () => {
    const onOpen = jest.fn();
    await render(
      <LanguageProvider>
        <SourceLine sources={[table, point, rule]} provisions={provisions} onOpen={onOpen} />
      </LanguageProvider>,
    );
    expect(screen.getByText('Unece 121', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText(regulation.name)).toBeNull();
    const link = screen.getByRole('link', {
      name: `${regulation.name} (${regulation.number}) punkt 5.4`,
    });
    expect(link.props.accessibilityHint).toBe('Visar lagtexten');
    await fireEvent.press(link);
    expect(onOpen).toHaveBeenCalledWith('unece-5-4');
    await fireEvent.press(
      screen.getByRole('link', { name: 'Trafikförordningen (1998:1276) 3 kap. 18 §' }),
    );
    expect(onOpen).toHaveBeenLastCalledWith('tf-3-18');
  });
});

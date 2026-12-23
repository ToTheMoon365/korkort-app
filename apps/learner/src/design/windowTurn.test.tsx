import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useOpenWindow, useWindowTurn } from './windowTurn';

/** How long no window has shown when one comes by itself. */
const rest = 500;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** A window that the learner opened. */
function Opened({ open }: { open: boolean }) {
  useOpenWindow(open);
  return null;
}

/** A window that comes by itself. */
function Coming({ name, wants, first }: { name: string; wants: boolean; first?: boolean }) {
  return useWindowTurn(wants, { first }) ? <Text>{name}</Text> : null;
}

interface Windows {
  opened?: boolean;
  survey?: boolean;
  exam?: boolean;
}

function Windows({ opened = false, survey = false, exam = false }: Windows) {
  return (
    <>
      <Opened open={opened} />
      <Coming name="survey" wants={survey} />
      <Coming name="exam" wants={exam} first />
    </>
  );
}

const shown = () => screen.queryAllByText(/./u).map((element) => element.props.children as string);

describe('the turns of the windows (SWR-APP-260, D-188)', () => {
  it('TC-APP-216 lets a window that comes by itself show after half a second without a window', async () => {
    await render(<Windows survey />);
    await wait(rest - 1);
    expect(shown()).toEqual([]);
    await wait(1);
    expect(shown()).toEqual(['survey']);
    await screen.rerender(<Windows />);
    expect(shown()).toEqual([]);
  });

  it('TC-APP-216 waits until a window that the learner opened has gone', async () => {
    await render(<Windows opened />);
    await screen.rerender(<Windows opened survey />);
    await wait(10 * rest);
    expect(shown()).toEqual([]);
    await screen.rerender(<Windows survey />);
    await wait(rest - 1);
    expect(shown()).toEqual([]);
    await wait(1);
    expect(shown()).toEqual(['survey']);
  });

  it('TC-APP-216 shows one window at a time, the first before the others', async () => {
    await render(<Windows survey exam />);
    await wait(10 * rest);
    expect(shown()).toEqual(['exam']);
    await screen.rerender(<Windows survey />);
    expect(shown()).toEqual([]);
    await wait(rest);
    expect(shown()).toEqual(['survey']);
    // The one that shows stays, also when the first one wants to come.
    await screen.rerender(<Windows survey exam />);
    await wait(10 * rest);
    expect(shown()).toEqual(['survey']);
  });

  it('TC-APP-216 forgets a window that no longer wants to come', async () => {
    await render(<Windows opened survey />);
    await screen.rerender(<Windows opened />);
    await screen.rerender(<Windows />);
    await wait(10 * rest);
    expect(shown()).toEqual([]);
  });
});

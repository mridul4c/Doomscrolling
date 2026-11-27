import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import { PixelRatio } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { ThemeProvider } from '@/core/theme';
import { brand } from '@/product/config/brand';
import { shareCopy } from '@/product/config/shareCopy';
import { ShareResultStep } from '@/product/features/onboarding/ShareResultStep';

import { MilestoneCard } from './MilestoneCard';
import { MilestoneShareScreen } from './MilestoneShareScreen';
import { ResultCard } from './ResultCard';

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];

beforeEach(() => {
  jest.clearAllMocks();
  events = [];
  initAnalytics(
    createAnalytics([
      {
        name: 'test',
        logEvent: (name, params) => events.push({ name, params }),
        setUserProperty: jest.fn(),
        setCollectionEnabled: jest.fn(),
        reset: jest.fn(),
      },
    ]),
  );
});

const HIDDEN = { includeHiddenElements: true };
const layout = (width: number, height: number) => ({ nativeEvent: { layout: { width, height } } });
const wrap = (node: React.ReactNode) => <ThemeProvider>{node}</ThemeProvider>;

async function measure(format: 'story' | 'square' = 'story') {
  await fireEvent(screen.getByTestId('share-preview-area'), 'layout', layout(300, 420));
  await fireEvent(
    screen.getByTestId('share-capture-card', HIDDEN),
    'layout',
    layout(360, format === 'story' ? 640 : 360),
  );
}

describe('ResultCard', () => {
  it('shows the years figure, per-year days, fine print and the call to action', async () => {
    await render(
      wrap(<ResultCard width={360} format="story" yearsOnPhone={12.625} daysPerYear={91.25} />),
    );
    expect(screen.getByText("At this rate, I'll spend")).toBeTruthy();
    expect(screen.getByText('12.6')).toBeTruthy();
    expect(screen.getByText('years')).toBeTruthy();
    expect(screen.getByText('of my remaining life on my phone.')).toBeTruthy();
    expect(screen.getByText('91 days every year')).toBeTruthy();
    expect(screen.getByText('An estimate from self-reported screen time.')).toBeTruthy();
    expect(screen.getByText(brand.name)).toBeTruthy();
    expect(screen.getByText(shareCopy.result.cta)).toBeTruthy();
  });

  it('uses the singular for exactly one year', async () => {
    await render(
      wrap(<ResultCard width={360} format="square" yearsOnPhone={1} daysPerYear={15} />),
    );
    expect(screen.getByText('year')).toBeTruthy();
  });

  it('ignores the system font scale so the exported image looks the same everywhere', async () => {
    await render(wrap(<ResultCard width={360} format="story" yearsOnPhone={5} daysPerYear={40} />));
    expect(screen.getByText('5').props.allowFontScaling).toBe(false);
  });
});

describe('MilestoneCard', () => {
  it.each([
    [7, 'in my first week.', 'DAY 7 OF 30'],
    [14, 'in two weeks.', 'DAY 14 OF 30'],
    [30, 'this month.', 'DAY 30 OF 30'],
  ] as const)('day %i reads "%s"', async (milestone, tail, eyebrow) => {
    await render(
      wrap(<MilestoneCard width={360} format="story" milestone={milestone} hoursWon={21} />),
    );
    expect(screen.getByText('I won back')).toBeTruthy();
    expect(screen.getByText('21')).toBeTruthy();
    expect(screen.getByText('hours')).toBeTruthy();
    expect(screen.getByText(tail)).toBeTruthy();
    expect(screen.getByText(eyebrow)).toBeTruthy();
  });

  it('shows a streak only when there is one', async () => {
    await render(
      wrap(<MilestoneCard width={360} format="story" milestone={7} hoursWon={5} streakDays={7} />),
    );
    expect(screen.getByText('7-day streak')).toBeTruthy();
    await render(wrap(<MilestoneCard width={360} format="story" milestone={7} hoursWon={5} />));
    expect(screen.queryByText(/-day streak/)).toBeNull();
  });
});

describe('ShareResultStep', () => {
  const answers = { age: '25_34', screen_time: 6 };

  it('previews the card, shares it, and reports result_shared with the format', async () => {
    const next = jest.fn();
    await render(
      wrap(
        <ShareResultStep
          step={{ id: 'share_result', type: 'custom', component: 'share_result' }}
          answers={answers}
          variant="control"
          next={next}
          back={jest.fn()}
        />,
      ),
    );
    await measure();
    expect(screen.getByText('Share your number')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('share-button'));
    await act(async () => {});

    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        width: 1080 / PixelRatio.get(),
        fileName: 'quitscroll-result-story',
      }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
    expect(events.filter((e) => e.name === 'result_shared')).toEqual([
      { name: 'result_shared', params: { format: 'story' } },
    ]);
    // Sharing is optional: Continue still moves on.
    await fireEvent.press(screen.getByTestId('step-cta'));
    expect(next).toHaveBeenCalled();
  });

  it('does not report a share that failed', async () => {
    (captureRef as jest.Mock).mockRejectedValueOnce(new Error('nope'));
    await render(
      wrap(
        <ShareResultStep
          step={{ id: 'share_result', type: 'custom', component: 'share_result' }}
          answers={answers}
          variant="control"
          next={jest.fn()}
          back={jest.fn()}
        />,
      ),
    );
    await measure();
    await fireEvent.press(screen.getByTestId('share-button'));
    await act(async () => {});
    expect(events.some((e) => e.name === 'result_shared')).toBe(false);
    expect(screen.getByTestId('share-message')).toBeTruthy();
  });
});

describe('MilestoneShareScreen', () => {
  it('shares the milestone card and reports milestone_shared', async () => {
    const onClose = jest.fn();
    await render(
      wrap(
        <MilestoneShareScreen
          params={{ milestone: 14, hoursWon: 9.8, streakDays: 12 }}
          onClose={onClose}
        />,
      ),
    );
    await measure('story');
    expect(screen.getByText('Share your win')).toBeTruthy();
    expect(screen.getAllByText('in two weeks.').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId('format-square'));
    await measure('square');
    await fireEvent.press(screen.getByTestId('share-button'));
    await act(async () => {});

    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ fileName: 'quitscroll-day14-square' }),
    );
    expect(events.find((e) => e.name === 'milestone_shared')?.params).toEqual({
      milestone: 14,
      format: 'square',
    });

    await fireEvent.press(screen.getByTestId('milestone-close'));
    expect(onClose).toHaveBeenCalled();
  });
});

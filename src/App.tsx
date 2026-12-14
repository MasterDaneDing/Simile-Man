import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  Paintbrush,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  CustomCharacterData,
  Pronoun,
  SimilePage4State,
  SimilePage6State,
  StoryScreen,
  VerdictChoice,
} from './types';
import {
  BALLOONS_SRC,
  GOOGLE_APPS_SCRIPT_URL,
  LOCATIONS,
  PAGE1_TEXT,
  PAGE4_ADJECTIVES,
  PAGE4_NOUNS,
  PAGE6_NOUNS,
  PAGE6_VERBS,
  pickRandom,
  RANDOM_PAIRS,
  resolveWheelWord,
  SIMILE_MAN_HAPPY_SRC,
  SIMILE_MAN_SRC,
  SIMILE_MAN_TOMATO_SRC,
  TOMATOES_SRC,
} from './utils/storyData';
import { CoverPage } from './components/CoverPage';
import { FormattedText } from './components/FormattedText';
import { ComposedCharacter } from './components/ComposedCharacter';
import { CustomCharacterCreatorModal } from './components/CustomCharacterCreatorModal';
import { RollingWheel } from './components/RollingWheel';
import {
  buildSimileStoryPdf,
  downloadStoryPdf,
  StoryPdfResult,
  uploadStoryPdfToDrive,
} from './utils/simileExporter';
import {
  hasDriveSave,
  isTeacherOverridePassword,
  markDriveSave,
} from './utils/driveSaveGate';

const SCREEN_ORDER: StoryScreen[] = [
  'cover',
  'page1',
  'page2',
  'page3',
  'page4',
  'page5',
  'page6',
  'page7',
  'page8',
  'prepage9',
  'page9',
  'page10',
];

const EMPTY_CHARACTER: CustomCharacterData = {
  bodyDataUrl: null,
  headDataUrl: null,
  headX: 0.5,
  headY: 0.24,
  headScale: 1.0,
  headTilt: 0,
};

export function App() {
  const [screen, setScreen] = useState<StoryScreen>('cover');
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');

  // Randomize locations & pair once per story session
  const sessionConfig = useMemo(() => {
    const page1Bg = pickRandom(LOCATIONS);
    const pairBg = pickRandom(LOCATIONS);
    const page45Bg = pickRandom(LOCATIONS);
    const page67Bg = pickRandom(LOCATIONS);
    const page8Bg = pickRandom(LOCATIONS);
    const page9Bg = pickRandom(LOCATIONS);
    const randomPair = pickRandom(RANDOM_PAIRS);
    return {
      page1Bg,
      pairBg,
      page45Bg,
      page67Bg,
      page8Bg,
      page9Bg,
      randomPair,
    };
  }, []);

  const [page4, setPage4] = useState<SimilePage4State>({
    name: '',
    pronoun: 'He',
    adjectiveChoice: 'slow',
    customAdjective: '',
    nounChoice: 'snail',
    customNoun: '',
    character: { ...EMPTY_CHARACTER },
    transformedCharacter: null,
  });

  const [page6, setPage6] = useState<SimilePage6State>({
    name: '',
    pronoun: 'He',
    verbChoice: 'eats',
    customVerb: '',
    nounChoice: 'pig',
    customNoun: '',
    character: { ...EMPTY_CHARACTER },
    transformedCharacter: null,
  });

  const [verdict, setVerdict] = useState<VerdictChoice>(null);

  // Modal state for creating / editing characters on pages 4, 5, 6, 7
  const [creatorTarget, setCreatorTarget] = useState<
    'page4' | 'page5' | 'page6' | 'page7' | null
  >(null);

  // Page 10 export & Drive upload state
  const [sendingToDrive, setSendingToDrive] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sentToDrive, setSentToDrive] = useState(false);
  const [driveStatusMsg, setDriveStatusMsg] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [cachedPdf, setCachedPdf] = useState<StoryPdfResult | null>(null);
  const [teacherUnlockInput, setTeacherUnlockInput] = useState('');
  const [showTeacherUnlock, setShowTeacherUnlock] = useState(false);

  const currentIdx = SCREEN_ORDER.indexOf(screen);
  const alreadySavedGate =
    sentToDrive || hasDriveSave(studentName, studentClass, 'story');

  const goNext = () => {
    if (currentIdx < SCREEN_ORDER.length - 1) {
      setScreen(SCREEN_ORDER[currentIdx + 1]);
    }
  };

  const goPrev = () => {
    if (currentIdx > 0) {
      setScreen(SCREEN_ORDER[currentIdx - 1]);
    }
  };

  const pageNumberLabel = (): string => {
    switch (screen) {
      case 'page1':
        return 'Page 1 of 9';
      case 'page2':
        return 'Page 2 of 9';
      case 'page3':
        return 'Page 3 of 9';
      case 'page4':
        return 'Page 4 of 9';
      case 'page5':
        return 'Page 5 of 9';
      case 'page6':
        return 'Page 6 of 9';
      case 'page7':
        return 'Page 7 of 9';
      case 'page8':
        return 'Page 8 of 9';
      case 'prepage9':
        return 'Your Choice!';
      case 'page9':
        return 'Page 9 of 9';
      case 'page10':
        return 'Finish & Send!';
      default:
        return '';
    }
  };

  const currentBackgroundSrc = (): string | undefined => {
    switch (screen) {
      case 'page1':
        return sessionConfig.page1Bg.src;
      case 'page2':
      case 'page3':
        return sessionConfig.pairBg.src;
      case 'page4':
      case 'page5':
        return sessionConfig.page45Bg.src;
      case 'page6':
      case 'page7':
        return sessionConfig.page67Bg.src;
      case 'page8':
        return sessionConfig.page8Bg.src;
      case 'page9':
        return sessionConfig.page9Bg.src;
      default:
        return undefined;
    }
  };

  const handleSendToMrDane = async () => {
    if (sendingToDrive || alreadySavedGate) return;
    setSendingToDrive(true);
    setDriveStatusMsg(null);
    setSendProgress(5);

    try {
      const pdf =
        cachedPdf ||
        (await buildSimileStoryPdf({
          studentName,
          studentClass,
          ...sessionConfig,
          page4,
          page6,
          verdict,
          onProgress: (pct) => setSendProgress(Math.round(pct * 0.7)),
        }));
      setCachedPdf(pdf);
      setSendProgress(75);

      await uploadStoryPdfToDrive(
        GOOGLE_APPS_SCRIPT_URL,
        studentName,
        studentClass,
        pdf
      );

      markDriveSave(studentName, studentClass, 'story');
      setSentToDrive(true);
      setSendProgress(100);
      setDriveStatusMsg({
        kind: 'success',
        text: `Sent to Mr. Dane's Google Drive, ${studentName}! Great job!`,
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Please check your connection and try again.';
      setDriveStatusMsg({
        kind: 'error',
        text: `Could not send to Google Drive: ${msg}`,
      });
    } finally {
      setSendingToDrive(false);
    }
  };

  const handleDownloadBackup = async () => {
    const pdf =
      cachedPdf ||
      (await buildSimileStoryPdf({
        studentName,
        studentClass,
        ...sessionConfig,
        page4,
        page6,
        verdict,
      }));
    setCachedPdf(pdf);
    await downloadStoryPdf(pdf);
  };

  if (screen === 'cover') {
    return (
      <CoverPage
        studentName={studentName}
        studentClass={studentClass}
        onChangeName={setStudentName}
        onChangeClass={setStudentClass}
        onStart={() => setScreen('page1')}
      />
    );
  }

  const bgSrc = currentBackgroundSrc();

  const renderPronounToggle = (
    value: Pronoun,
    onChange: (p: Pronoun) => void
  ) => (
    <span className="inline-flex rounded-xl storybook-border overflow-hidden align-middle mx-1 bg-white">
      {(['He', 'She'] as const).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={`px-3 py-1 font-bold text-lg sm:text-xl cursor-pointer transition-colors ${
            value === p ? 'bg-[#ffd93d] text-[#3a2e28]' : 'bg-white text-[#3a2e28]/60'
          }`}
        >
          {p}
        </button>
      ))}
    </span>
  );

  const page5Char = page4.transformedCharacter || page4.character;
  const page7Char = page6.transformedCharacter || page6.character;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-between p-3 sm:p-5 bg-[#fff5e1]">
      {/* Top Bar */}
      <header className="w-full max-w-6xl flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="px-4 py-1.5 rounded-full storybook-border bg-[#ffd93d] font-bold text-base sm:text-lg">
            Simile Man!
          </span>
          <span className="hidden sm:inline-block px-3 py-1.5 rounded-full storybook-border bg-white font-bold text-sm">
            {studentName} ({studentClass})
          </span>
        </div>

        <div className="px-4 py-1.5 rounded-full storybook-border bg-white font-bold text-base sm:text-lg">
          {pageNumberLabel()}
        </div>
      </header>

      {/* Main Story Stage */}
      <main className="w-full max-w-6xl flex-1 flex flex-col items-center justify-center">
        {screen === 'prepage9' ? (
          <div className="w-full max-w-3xl rounded-[32px] storybook-border storybook-shadow bg-[#fffaf0] p-6 sm:p-10 flex flex-col items-center gap-6 text-center">
            <h2 className="text-4xl sm:text-5xl font-bold text-[#7c3aed]">
              What do you think?
            </h2>
            <p className="text-xl sm:text-2xl font-bold text-[#3a2e28]">
              Select your answer to see what happens to Simile Man!
            </p>
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5 mt-2">
              <button
                type="button"
                onClick={() => {
                  setVerdict('good');
                  setScreen('page9');
                }}
                className={`p-6 rounded-3xl storybook-btn flex flex-col items-center gap-3 text-2xl sm:text-3xl font-bold ${
                  verdict === 'good'
                    ? 'bg-[#4ade80] ring-4 ring-[#3a2e28]'
                    : 'bg-[#bbf7d0] hover:bg-[#86efac]'
                }`}
              >
                <ThumbsUp className="w-12 h-12 text-[#166534]" />
                <span>Yes, he&apos;s good!</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setVerdict('terrible');
                  setScreen('page9');
                }}
                className={`p-6 rounded-3xl storybook-btn flex flex-col items-center gap-3 text-2xl sm:text-3xl font-bold ${
                  verdict === 'terrible'
                    ? 'bg-[#f87171] ring-4 ring-[#3a2e28]'
                    : 'bg-[#fecaca] hover:bg-[#fca5a5]'
                }`}
              >
                <ThumbsDown className="w-12 h-12 text-[#991b1b]" />
                <span>No, he&apos;s terrible!</span>
              </button>
            </div>
          </div>
        ) : screen === 'page10' ? (
          <div className="w-full max-w-3xl rounded-[32px] storybook-border storybook-shadow bg-[#fffaf0] p-6 sm:p-10 flex flex-col items-center gap-6 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ffd93d] storybook-border font-bold">
              <Sparkles className="w-5 h-5 text-[#dc2626]" />
              <span>The End!</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold text-[#3a2e28]">
              Great job, {studentName}!
            </h2>
            <p className="text-lg sm:text-xl text-[#3a2e28]/85 max-w-xl">
              Tap <strong>Send to Mr. Dane!</strong> to turn your cover and pages 1–9 into a PDF and save it to Google Drive.
            </p>

            <div className="w-full max-w-md flex flex-col gap-3">
              <button
                type="button"
                disabled={sendingToDrive || alreadySavedGate}
                onClick={handleSendToMrDane}
                className={`w-full py-4 px-6 rounded-2xl storybook-btn text-2xl font-bold flex items-center justify-center gap-3 ${
                  alreadySavedGate
                    ? 'bg-[#d1d5db] text-[#374151]'
                    : 'bg-[#4ade80] hover:bg-[#3fd072] text-[#3a2e28]'
                }`}
              >
                {sendingToDrive ? (
                  <>
                    <Loader2 className="w-7 h-7 animate-spin" />
                    <span>Sending... {sendProgress}%</span>
                  </>
                ) : alreadySavedGate ? (
                  <>
                    <CheckCircle2 className="w-7 h-7 text-[#15803d]" />
                    <span>Sent to Mr. Dane!</span>
                  </>
                ) : (
                  <>
                    <Send className="w-7 h-7" />
                    <span>Send to Mr. Dane!</span>
                  </>
                )}
              </button>

              {driveStatusMsg && (
                <div
                  className={`p-4 rounded-2xl storybook-border font-bold text-base ${
                    driveStatusMsg.kind === 'success'
                      ? 'bg-[#dcfce7] text-[#166534]'
                      : 'bg-[#fee2e2] text-[#991b1b]'
                  }`}
                >
                  {driveStatusMsg.text}
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadBackup}
                className="w-full py-3 px-5 rounded-2xl storybook-btn bg-[#e0f2fe] hover:bg-[#bae6fd] text-lg font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                <span>Download PDF Copy</span>
              </button>

              {alreadySavedGate && (
                <div className="mt-2">
                  {!showTeacherUnlock ? (
                    <button
                      type="button"
                      onClick={() => setShowTeacherUnlock(true)}
                      className="text-xs text-[#3a2e28]/50 underline cursor-pointer inline-flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" /> Teacher: unlock to send again
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 justify-center mt-1">
                      <input
                        type="password"
                        value={teacherUnlockInput}
                        onChange={(e) => setTeacherUnlockInput(e.target.value)}
                        placeholder="Teacher password"
                        className="px-3 py-1.5 rounded-xl storybook-border bg-white text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (isTeacherOverridePassword(teacherUnlockInput)) {
                            setSentToDrive(false);
                            setShowTeacherUnlock(false);
                            setTeacherUnlockInput('');
                            setDriveStatusMsg(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl storybook-border bg-[#ffd93d] text-sm font-bold cursor-pointer"
                      >
                        Unlock
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Visual Storybook Stage (Pages 1-9) */
          <div className="w-full rounded-[32px] storybook-border storybook-shadow bg-[#fffaf0] overflow-hidden flex flex-col">
            {/* Picture Area */}
            <div className="relative w-full aspect-[16/9] max-h-[520px] bg-[#e0f2fe] overflow-hidden flex items-center justify-center">
              {bgSrc && (
                <img
                  src={bgSrc}
                  alt="Story background"
                  className="absolute inset-0 w-full h-full object-cover"
                  draggable={false}
                />
              )}

              {/* Subtle vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

              {/* Page 1: Simile Man flying & moving about randomly */}
              {screen === 'page1' && (
                <div className="relative z-10 w-56 h-56 sm:w-72 sm:h-72 -translate-y-4 animate-hero-wander">
                  <img
                    src={SIMILE_MAN_SRC}
                    alt="Simile Man"
                    className="w-full h-full object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                    draggable={false}
                  />
                </div>
              )}

              {/* Page 2: Random Pair Before (large, on the ground) */}
              {screen === 'page2' && (
                <div className="absolute inset-x-0 bottom-2 z-10 flex justify-center pointer-events-none">
                  <img
                    src={sessionConfig.randomPair.beforeCharSrc}
                    alt={sessionConfig.randomPair.beforeCharName}
                    className="w-72 h-72 sm:w-[360px] sm:h-[360px] object-contain object-bottom animate-alive drop-shadow-[0_12px_16px_rgba(0,0,0,0.35)]"
                    draggable={false}
                  />
                </div>
              )}

              {/* Page 3: Simile Man flying + Random Pair After on the ground */}
              {screen === 'page3' && (
                <div className="relative z-10 w-full h-full">
                  <img
                    src={SIMILE_MAN_SRC}
                    alt="Simile Man"
                    className="absolute left-[10%] sm:left-[16%] top-4 sm:top-6 w-44 h-44 sm:w-60 sm:h-60 object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                    draggable={false}
                  />
                  <img
                    src={sessionConfig.randomPair.afterCharSrc}
                    alt={sessionConfig.randomPair.afterCharName}
                    className="absolute right-[8%] sm:right-[14%] bottom-2 w-64 h-64 sm:w-[340px] sm:h-[340px] object-contain object-bottom animate-alive-alt drop-shadow-[0_12px_16px_rgba(0,0,0,0.35)]"
                    draggable={false}
                  />
                </div>
              )}

              {/* Page 4: Student Character 1 (large, on the ground) */}
              {screen === 'page4' && (
                <div className="relative z-10 w-full h-full flex flex-col items-center justify-end pb-2">
                  {page4.character.bodyDataUrl || page4.character.headDataUrl ? (
                    <>
                      <ComposedCharacter
                        character={page4.character}
                        alt={page4.name || 'My character'}
                        className="w-64 h-64 sm:w-[340px] sm:h-[340px]"
                      />
                      <button
                        type="button"
                        onClick={() => setCreatorTarget('page4')}
                        className="absolute top-3 right-3 px-4 py-2 rounded-2xl storybook-btn bg-[#ffd93d] font-bold text-sm sm:text-base flex items-center gap-2"
                      >
                        <Paintbrush className="w-4 h-4" />
                        <span>Redraw / Change Head</span>
                      </button>
                    </>
                  ) : (
                    <div className="m-auto">
                      <button
                        type="button"
                        onClick={() => setCreatorTarget('page4')}
                        className="px-6 py-4 rounded-3xl storybook-btn bg-[#ffd93d] hover:bg-[#fcd34d] font-bold text-xl sm:text-2xl flex items-center gap-3"
                      >
                        <Paintbrush className="w-7 h-7" />
                        <span>Draw Character &amp; Add Photo Head!</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Page 5: Simile Man flying + Page 4 Character on the ground (with Edit option) */}
              {screen === 'page5' && (
                <div className="relative z-10 w-full h-full">
                  <img
                    src={SIMILE_MAN_SRC}
                    alt="Simile Man"
                    className="absolute left-[10%] sm:left-[16%] top-4 sm:top-6 w-44 h-44 sm:w-60 sm:h-60 object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                    draggable={false}
                  />
                  <div className="absolute right-[8%] sm:right-[14%] bottom-2 flex flex-col items-center">
                    <ComposedCharacter
                      character={page5Char}
                      alt={page4.name || 'Transformed character'}
                      className="w-64 h-64 sm:w-[330px] sm:h-[330px]"
                      animateClass="animate-alive-alt"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatorTarget('page5')}
                    className="absolute top-3 right-3 px-4 py-2 rounded-2xl storybook-btn bg-[#ffd93d] font-bold text-sm sm:text-base flex items-center gap-2"
                  >
                    <Paintbrush className="w-4 h-4" />
                    <span>Edit Character</span>
                  </button>
                </div>
              )}

              {/* Page 6: Student Character 2 (large, on the ground) */}
              {screen === 'page6' && (
                <div className="relative z-10 w-full h-full flex flex-col items-center justify-end pb-2">
                  {page6.character.bodyDataUrl || page6.character.headDataUrl ? (
                    <>
                      <ComposedCharacter
                        character={page6.character}
                        alt={page6.name || 'My character'}
                        className="w-64 h-64 sm:w-[340px] sm:h-[340px]"
                      />
                      <button
                        type="button"
                        onClick={() => setCreatorTarget('page6')}
                        className="absolute top-3 right-3 px-4 py-2 rounded-2xl storybook-btn bg-[#ffd93d] font-bold text-sm sm:text-base flex items-center gap-2"
                      >
                        <Paintbrush className="w-4 h-4" />
                        <span>Redraw / Change Head</span>
                      </button>
                    </>
                  ) : (
                    <div className="m-auto">
                      <button
                        type="button"
                        onClick={() => setCreatorTarget('page6')}
                        className="px-6 py-4 rounded-3xl storybook-btn bg-[#ffd93d] hover:bg-[#fcd34d] font-bold text-xl sm:text-2xl flex items-center gap-3"
                      >
                        <Paintbrush className="w-7 h-7" />
                        <span>Draw Character &amp; Add Photo Head!</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Page 7: Simile Man flying + Page 6 Character on the ground (with Edit option) */}
              {screen === 'page7' && (
                <div className="relative z-10 w-full h-full">
                  <img
                    src={SIMILE_MAN_SRC}
                    alt="Simile Man"
                    className="absolute left-[10%] sm:left-[16%] top-4 sm:top-6 w-44 h-44 sm:w-60 sm:h-60 object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                    draggable={false}
                  />
                  <div className="absolute right-[8%] sm:right-[14%] bottom-2 flex flex-col items-center">
                    <ComposedCharacter
                      character={page7Char}
                      alt={page6.name || 'Transformed character'}
                      className="w-64 h-64 sm:w-[330px] sm:h-[330px]"
                      animateClass="animate-alive-alt"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatorTarget('page7')}
                    className="absolute top-3 right-3 px-4 py-2 rounded-2xl storybook-btn bg-[#ffd93d] font-bold text-sm sm:text-base flex items-center gap-2"
                  >
                    <Paintbrush className="w-4 h-4" />
                    <span>Edit Character</span>
                  </button>
                </div>
              )}

              {/* Page 8: Simile Man flying + all 3 modified characters standing along the ground */}
              {screen === 'page8' && (
                <div className="relative z-10 w-full h-full">
                  <img
                    src={SIMILE_MAN_SRC}
                    alt="Simile Man"
                    className="absolute left-4 sm:left-8 top-3 sm:top-5 w-36 h-36 sm:w-52 sm:h-52 object-contain animate-alive drop-shadow-[0_8px_12px_rgba(0,0,0,0.3)]"
                    draggable={false}
                  />
                  <div className="absolute inset-x-0 bottom-2 flex items-end justify-around px-4 sm:px-10 gap-2">
                    <img
                      src={sessionConfig.randomPair.afterCharSrc}
                      alt={sessionConfig.randomPair.afterCharName}
                      className="w-40 h-40 sm:w-64 sm:h-64 object-contain object-bottom animate-alive-alt drop-shadow-[0_10px_14px_rgba(0,0,0,0.35)]"
                      draggable={false}
                    />
                    <ComposedCharacter
                      character={page5Char}
                      alt="Character 5"
                      className="w-40 h-40 sm:w-60 sm:h-60"
                    />
                    <ComposedCharacter
                      character={page7Char}
                      alt="Character 7"
                      className="w-40 h-40 sm:w-60 sm:h-60"
                      animateClass="animate-alive-alt"
                    />
                  </div>
                </div>
              )}

              {/* Page 9: Balloons or Tomatoes */}
              {screen === 'page9' && (
                <div className="relative z-10 w-full h-full flex items-center justify-center gap-2 sm:gap-6 px-4">
                  {verdict === 'terrible' ? (
                    <>
                      <img
                        src={TOMATOES_SRC}
                        alt="Flying tomatoes"
                        className="w-36 h-36 sm:w-56 sm:h-56 object-contain animate-tomato"
                        draggable={false}
                      />
                      <img
                        src={SIMILE_MAN_TOMATO_SRC}
                        alt="Simile Man covered in tomato"
                        className="w-48 h-48 sm:w-72 sm:h-72 object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                        draggable={false}
                      />
                      <img
                        src={TOMATOES_SRC}
                        alt="Flying tomatoes"
                        className="w-36 h-36 sm:w-56 sm:h-56 object-contain animate-tomato -scale-x-100"
                        draggable={false}
                      />
                    </>
                  ) : (
                    <>
                      <img
                        src={BALLOONS_SRC}
                        alt="Party balloons"
                        className="w-36 h-36 sm:w-60 sm:h-60 object-contain animate-balloon"
                        draggable={false}
                      />
                      <img
                        src={SIMILE_MAN_HAPPY_SRC}
                        alt="Happy Simile Man"
                        className="w-48 h-48 sm:w-72 sm:h-72 object-contain animate-alive drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]"
                        draggable={false}
                      />
                      <img
                        src={BALLOONS_SRC}
                        alt="Party balloons"
                        className="w-36 h-36 sm:w-60 sm:h-60 object-contain animate-balloon -scale-x-100"
                        draggable={false}
                      />
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Caption / Interactive Sentence Area */}
            <div className="p-4 sm:p-6 bg-[#fffaf0] border-t-[3px] border-[#3a2e28] text-xl sm:text-2xl font-bold leading-relaxed text-[#3a2e28]">
              {screen === 'page1' && <FormattedText text={PAGE1_TEXT} />}

              {screen === 'page2' && (
                <FormattedText text={sessionConfig.randomPair.page2Text} />
              )}

              {(screen === 'page3' || screen === 'page5' || screen === 'page7') && (
                <span>Simile Man is here to help!</span>
              )}

              {screen === 'page4' && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
                  <span>Oh look, it is</span>
                  <input
                    type="text"
                    value={page4.name}
                    onChange={(e) => setPage4((p) => ({ ...p, name: e.target.value }))}
                    placeholder="type name here"
                    maxLength={25}
                    className="w-44 sm:w-52 px-3 py-1 rounded-xl storybook-border bg-white text-[#3a2e28] text-lg sm:text-xl font-bold"
                  />
                  <span>.</span>
                  {renderPronounToggle(page4.pronoun, (pronoun) =>
                    setPage4((p) => ({ ...p, pronoun }))
                  )}
                  <span>is as</span>
                  <RollingWheel
                    items={PAGE4_ADJECTIVES}
                    value={page4.adjectiveChoice}
                    onChange={(v) => setPage4((p) => ({ ...p, adjectiveChoice: v }))}
                    ariaLabel="Choose adjective"
                  />
                  {page4.adjectiveChoice === 'WRITE YOUR OWN' && (
                    <input
                      type="text"
                      value={page4.customAdjective}
                      onChange={(e) =>
                        setPage4((p) => ({ ...p, customAdjective: e.target.value }))
                      }
                      placeholder="your word"
                      maxLength={20}
                      className="w-36 px-3 py-1 rounded-xl storybook-border bg-white text-[#dc2626] text-lg sm:text-xl font-bold"
                    />
                  )}
                  <span>as a</span>
                  <RollingWheel
                    items={PAGE4_NOUNS}
                    value={page4.nounChoice}
                    onChange={(v) => setPage4((p) => ({ ...p, nounChoice: v }))}
                    ariaLabel="Choose noun"
                    accentBg="bg-[#38bdf8]"
                  />
                  {page4.nounChoice === 'WRITE YOUR OWN' && (
                    <input
                      type="text"
                      value={page4.customNoun}
                      onChange={(e) =>
                        setPage4((p) => ({ ...p, customNoun: e.target.value }))
                      }
                      placeholder="your word"
                      maxLength={20}
                      className="w-36 px-3 py-1 rounded-xl storybook-border bg-white text-[#dc2626] text-lg sm:text-xl font-bold"
                    />
                  )}
                  <span>.</span>
                  <div className="w-full text-base sm:text-lg text-[#3a2e28]/75 mt-1">
                    Preview:{' '}
                    <FormattedText
                      text={`Oh look, it is ${page4.name.trim() || '___'}. ${
                        page4.pronoun
                      } is as *${resolveWheelWord(
                        page4.adjectiveChoice,
                        page4.customAdjective
                      )}* as a *${resolveWheelWord(
                        page4.nounChoice,
                        page4.customNoun
                      )}*.`}
                    />
                  </div>
                </div>
              )}

              {screen === 'page6' && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
                  <span>Oh! I can see</span>
                  <input
                    type="text"
                    value={page6.name}
                    onChange={(e) => setPage6((p) => ({ ...p, name: e.target.value }))}
                    placeholder="type name"
                    maxLength={25}
                    className="w-44 sm:w-52 px-3 py-1 rounded-xl storybook-border bg-white text-[#3a2e28] text-lg sm:text-xl font-bold"
                  />
                  <span>.</span>
                  {renderPronounToggle(page6.pronoun, (pronoun) =>
                    setPage6((p) => ({ ...p, pronoun }))
                  )}
                  <RollingWheel
                    items={PAGE6_VERBS}
                    value={page6.verbChoice}
                    onChange={(v) => setPage6((p) => ({ ...p, verbChoice: v }))}
                    ariaLabel="Choose verb"
                  />
                  {page6.verbChoice === 'WRITE YOUR OWN' && (
                    <input
                      type="text"
                      value={page6.customVerb}
                      onChange={(e) =>
                        setPage6((p) => ({ ...p, customVerb: e.target.value }))
                      }
                      placeholder="your verb"
                      maxLength={20}
                      className="w-36 px-3 py-1 rounded-xl storybook-border bg-white text-[#dc2626] text-lg sm:text-xl font-bold"
                    />
                  )}
                  <span>like a</span>
                  <RollingWheel
                    items={PAGE6_NOUNS}
                    value={page6.nounChoice}
                    onChange={(v) => setPage6((p) => ({ ...p, nounChoice: v }))}
                    ariaLabel="Choose animal or thing"
                    accentBg="bg-[#38bdf8]"
                  />
                  {page6.nounChoice === 'WRITE YOUR OWN' && (
                    <input
                      type="text"
                      value={page6.customNoun}
                      onChange={(e) =>
                        setPage6((p) => ({ ...p, customNoun: e.target.value }))
                      }
                      placeholder="your word"
                      maxLength={20}
                      className="w-36 px-3 py-1 rounded-xl storybook-border bg-white text-[#dc2626] text-lg sm:text-xl font-bold"
                    />
                  )}
                  <span>.</span>
                  <div className="w-full text-base sm:text-lg text-[#3a2e28]/75 mt-1">
                    Preview:{' '}
                    <FormattedText
                      text={`Oh! I can see ${page6.name.trim() || '___'}. ${
                        page6.pronoun
                      } *${resolveWheelWord(
                        page6.verbChoice,
                        page6.customVerb
                      )}* like a *${resolveWheelWord(
                        page6.nounChoice,
                        page6.customNoun
                      )}*.`}
                    />
                  </div>
                </div>
              )}

              {screen === 'page8' && (
                <span>Do you think Simile Man is a good superhero?</span>
              )}

              {screen === 'page9' && (
                <FormattedText
                  text={
                    verdict === 'terrible'
                      ? "No, he's *terrible!* Splash!"
                      : "Yes, he's *good!* Hooray for Simile Man!"
                  }
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <footer className="w-full max-w-6xl flex items-center justify-between gap-4 mt-4">
        <button
          type="button"
          onClick={goPrev}
          className="px-5 py-3 rounded-2xl storybook-btn bg-white font-bold text-lg flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>

        {screen !== 'page10' && (
          <button
            type="button"
            disabled={screen === 'prepage9' && verdict === null}
            onClick={goNext}
            className="px-6 py-3 rounded-2xl storybook-btn bg-[#ffd93d] hover:bg-[#fcd34d] font-bold text-lg flex items-center gap-2"
          >
            <span>Next</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </footer>

      {/* Character Creator / Editor Modal */}
      <CustomCharacterCreatorModal
        isOpen={creatorTarget !== null}
        title={
          creatorTarget === 'page5' || creatorTarget === 'page7'
            ? 'Edit Your Character!'
            : 'Create Your Character!'
        }
        subtitle={
          creatorTarget === 'page5' || creatorTarget === 'page7'
            ? 'Draw on your character to show what Simile Man turned them into!'
            : 'Draw your character body, and optionally take or upload a photo of your head!'
        }
        initialCharacter={
          creatorTarget === 'page4'
            ? page4.character
            : creatorTarget === 'page5'
              ? page4.transformedCharacter || page4.character
              : creatorTarget === 'page6'
                ? page6.character
                : creatorTarget === 'page7'
                  ? page6.transformedCharacter || page6.character
                  : null
        }
        onClose={() => setCreatorTarget(null)}
        onComplete={(char) => {
          if (creatorTarget === 'page4') {
            setPage4((p) => ({ ...p, character: char }));
          } else if (creatorTarget === 'page5') {
            setPage4((p) => ({ ...p, transformedCharacter: char }));
          } else if (creatorTarget === 'page6') {
            setPage6((p) => ({ ...p, character: char }));
          } else if (creatorTarget === 'page7') {
            setPage6((p) => ({ ...p, transformedCharacter: char }));
          }
          setCreatorTarget(null);
        }}
      />
    </div>
  );
}

export default App;

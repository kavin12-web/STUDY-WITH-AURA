import type { NotificationLanguage, NotificationStyle } from '../types/study';

export type DialogueCategory =
  | 'tasks'
  | 'exams'
  | 'revision'
  | 'focus'
  | 'achievements'
  | 'dailyGoals'
  | 'brainGames';

export const NOTIFICATION_DIALOGUES: Record<
  NotificationLanguage,
  Record<NotificationStyle, Record<DialogueCategory, string[]>>
> = {
  en: {
    normal: {
      tasks: [
        'A scheduled study task is ready for your attention.',
        'You have a pending task awaiting completion.',
        'Task reminder: check your priority checklist.',
      ],
      exams: [
        'An upcoming examination is approaching on your calendar.',
        'Review your exam syllabus checklist to stay on track.',
        'Scheduled exam prep reminder: practice a few bank questions.',
      ],
      revision: [
        'Memory Lab flashcards are ready for spaced repetition.',
        'A scheduled chapter revision session is due today.',
        'Keep your recall sharp with a quick revision pass.',
      ],
      focus: [
        'Your focus session is complete. Well done.',
        'Time to start a focused study block.',
        'Take a mindful break before your next session.',
      ],
      achievements: [
        'New milestone reached in your Aura Trophy Room.',
        'Your consistency unlocked a new achievement badge.',
        'Progress logged toward your next Aura tier.',
      ],
      dailyGoals: [
        'Daily study goal completed. Great discipline.',
        'Stay steady—every focused minute counts toward today’s goal.',
        'Check your Daily Briefing to finish today strong.',
      ],
      brainGames: [
        'Today’s Brain Challenge is ready for a quick warm-up.',
        'A short cognitive puzzle helps sharpen focus between study blocks.',
        'New Brain Games score recorded locally.',
      ],
    },
    fun: {
      tasks: [
        'Your goals called. Time to check off that task.',
        'Plot twist: you finish this task 20 minutes early.',
        'Pending task alert—give it a quick 10-minute sprint.',
      ],
      exams: [
        'Exam countdown check-in: future you is already smiling.',
        'Time to show that syllabus who is boss.',
        'One mock question now saves three panics later.',
      ],
      revision: [
        'Don’t let formulas play hide-and-seek—quick review time.',
        'Brain cache refresh incoming: flip a few flashcards.',
        'Your notebook misses you. Give a chapter 10 minutes.',
      ],
      focus: [
        'Main character moment: Study mode ON.',
        'Your focus era starts right now.',
        'Timer done! Hydration check and a stretch.',
      ],
      achievements: [
        'Badge unlocked! Adding shine to your Trophy Room.',
        'Look at that XP climbing—keep the streak rolling.',
        'Aura points secured. Smooth work.',
      ],
      dailyGoals: [
        'Daily goal smashed! Cue the quiet victory nod.',
        'Almost at the finish line for today’s goal.',
        'Clean sweep on today’s target—solid effort.',
      ],
      brainGames: [
        'Warm up the circuits with today’s Brain Challenge.',
        'Quick puzzle break unlocked—beat your personal best.',
        'Logic mode activated! Ready for a fast sprint?',
      ],
    },
    motivational: {
      tasks: [
        'One small task. One big step forward.',
        'Your future self is counting on the discipline you show today.',
        'Progress is built one completed item at a time.',
      ],
      exams: [
        'Calm preparation beats last-minute stress every single time.',
        'Every question practiced builds real exam confidence.',
        'Stay steady—your preparation compounds every day.',
      ],
      revision: [
        'Repetition turns effort into effortless recall.',
        'Revising today protects weeks of hard learning.',
        'Master the basics repeatedly and tough problems become simple.',
      ],
      focus: [
        'Deep focus is a superpower—protect this quiet block.',
        'Twenty-five unbroken minutes can change your whole day.',
        'Consistency creates momentum. Start small and stay present.',
      ],
      achievements: [
        'Earned through genuine effort—never luck.',
        'Every milestone reflects hours of quiet persistence.',
        'Keep building your standard of excellence.',
      ],
      dailyGoals: [
        'You kept your promise to yourself today.',
        'Small daily targets build extraordinary long-term results.',
        'Finish what you started today with quiet pride.',
      ],
      brainGames: [
        'Train curiosity and patience with a quick mental warm-up.',
        'Sharp thinking starts with deliberate practice.',
        'Challenge yourself gently and track your own growth.',
      ],
    },
  },
  tanglish: {
    normal: {
      tasks: [
        'Pending task unna wait pannitu irukku—ippo mudichidalaam.',
        'Oru scheduled task time vandhuduchu, check pannunga.',
        'Task reminder: konjam focus panni complete pannunga.',
      ],
      exams: [
        'Exam countdown kitta varudhu—syllabus check pannunga.',
        'Inniku oru mock question practice pannaa nalla confidence varum.',
        'Exam prep reminder: key topics oru round revise pannunga.',
      ],
      revision: [
        'Memory Lab flashcards revision-ku ready-aa irukku.',
        'Chapter revision schedule due aagiduchu, 10 mins paakalaama?',
        'Munna padichadha marakkaama irukka quick revision pannunga.',
      ],
      focus: [
        'Focus session super-aa mudinjiduchu!',
        'Brooo, focus mode ON pannalaama?',
        'Chinna break eduthuttu adutha study block start pannunga.',
      ],
      achievements: [
        'Pudhu Achievement badge unlock aayiduchu!',
        'Semma XP gain! Ungal Aura progress rise aagudhu.',
        'Consistency pay off aagudhu—badge secured.',
      ],
      dailyGoals: [
        'Inniku daily study goal complete pannitinga!',
        'Goal achieve panna konjam minutes dhaan baaki irukku.',
        'Super discipline—daily target successfully logged.',
      ],
      brainGames: [
        'Inniku Daily Brain Challenge try panni paarunga.',
        'Study naduvula oru quick puzzle warm-up pannalaam.',
        'Pudhu personal best score record aayiduchu.',
      ],
    },
    fun: {
      tasks: [
        'Pending task unna paathu wait pannitu irukku—mudichidu bro!',
        'Inniku un comeback day! Indha task-a 15 mins-la finish pannu.',
        'To-do list-la oru tick pottu mass kaattu.',
      ],
      exams: [
        'Exam hall-la gethu kaatta ippo konjam practice podhum.',
        'Question bank-la oru round aadi paakalaama?',
        'Tension vendam, steady-aa padichaa paper easy dhaan.',
      ],
      revision: [
        'Padichadhu escape aagaradhukku munnaadi flashcards flip pannu!',
        'Brain refresh time: 5 cards review panni score yerthu.',
        'Revision panninaa exam time-la tension-ey illa.',
      ],
      focus: [
        'Brooo, focus mode ON pannalaama? Phone silent-la podu!',
        'Main character energy: 25 mins distraction-free sprint.',
        'Semma progress! Continue pannidu!',
      ],
      achievements: [
        'Vera level! Pudhu badge Trophy Room-ku vandhuduchu!',
        'XP meter fire-aa yerudhu—keep going!',
        'Rank promotion kitta varudhu, vidama adi!',
      ],
      dailyGoals: [
        'Inniku goal-a clean sweep pannitta! Semma!',
        'Konjam dhaan baaki—today’s goal-a finish panni vidu.',
        'Un future self unakku thanks sollum!',
      ],
      brainGames: [
        'Brain-ku oru chinna gym session—puzzle open pannu!',
        'Number Ninja illa Chess tactic oru kai paakalaama?',
        'Un personal best-a beat panna ready-aa?',
      ],
    },
    motivational: {
      tasks: [
        'Chinna chinna steps dhaan periya success-ku base.',
        'Un future self unakku thanks sollum—indha task-a mudichidu.',
        'Today’s effort dhaan tomorrow’s confidence.',
      ],
      exams: [
        'Daily steady prep irundhaa endha exam-um bayam illa.',
        'Orutharoda consistency dhaan avanga biggest strength.',
        'Calm-aa padichaa tough chapter kooda clear aagum.',
      ],
      revision: [
        'Revision pannaa dhaan padichadhu namma koodave irukkum.',
        'Daily 10 nimisham revise pannaa exam week super calm-aa irukkum.',
        'Clear understanding + revision = unstoppable confidence.',
      ],
      focus: [
        'Oru distracted hour vida, 25 mins deep focus romba powerful.',
        'Inniku nee podura effort nalaiku unna munnadi kondu pogum.',
        'Start pannradhu dhaan kashtam—once started, flow vandhudum.',
      ],
      achievements: [
        'Idhu ellam un real hard work-oda result.',
        'Oru oru badge-um un steady effort-oda adaiyalam.',
        'Keep raising your standard quietly.',
      ],
      dailyGoals: [
        'Unakku nee kudutha promise-a inniku kaapaathitta.',
        'Daily goal complete pannradhu periya habit victory.',
        'Indha consistency-a maintain pannaa edhuvume possible.',
      ],
      brainGames: [
        'Sharp thinking daily curiosity-la irundhu varudhu.',
        'Patience-um logic-um serndhaa endha puzzle-um solve pannalaam.',
        'Compare only with yesterday’s version of you.',
      ],
    },
  },
};

export function pickAuraDialogue(
  category: DialogueCategory,
  language: NotificationLanguage = 'en',
  style: NotificationStyle = 'motivational',
  seedIndex?: number
): string {
  const pool =
    NOTIFICATION_DIALOGUES[language]?.[style]?.[category] ??
    NOTIFICATION_DIALOGUES.en.normal[category];
  if (!pool || pool.length === 0) return 'Keep going with STUDY WITH AURA.';
  const idx =
    typeof seedIndex === 'number'
      ? Math.abs(seedIndex) % pool.length
      : Math.floor(Math.random() * pool.length);
  return pool[idx];
}

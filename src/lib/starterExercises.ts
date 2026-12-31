// The basic exercises a new phone can start with. The text was written for this app, and the pictures
// are free to share: see THIRD-PARTY-NOTICES.txt.
import type { Exercise } from './types.ts';

export type StarterExercise = Omit<Exercise, 'id' | 'notes' | 'hidden'> & { /** A file in assets/starter. */ picture: string };

export const STARTER_EXERCISES: StarterExercise[] = [
  {
    name: "Bench Press",
    muscleGroup: "Chest",
    measure: "reps",
    usesWeight: true,
    defaultReps: [12, 12, 12],
    primaryMuscles: ["chest"],
    secondaryMuscles: ["front-delts", "triceps"],
    instructions: `
1. Sit on the end of a flat bench with a dumbbell standing on each thigh.
2. Lie back, bringing the dumbbells with you, and plant both feet on the floor.
3. Hold them above your chest with straight arms.
4. Lower them slowly to the sides of your chest, with your elbows angled partway toward your ribs.
5. Press back up until your arms are straight.`.trim(),
    tips: `
1. Start light. Two dumbbells are harder to balance than one bar.
2. Keep your wrists straight, right above your elbows.
3. Keep your shoulder blades pulled back against the bench.
4. When you finish, bring the dumbbells to your thighs and sit up with them.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=dGqI0Z5ul4k",
    url: `
Dumbbell bench press (Muscle & Strength) https://www.muscleandstrength.com/exercises/dumbbell-bench-press.html
How to bench press (Cleveland Clinic) https://health.clevelandclinic.org/bench-press-form
Video: How to Work Around Shoulder Pain for the DB Bench Press (Capital District Sport and Fitness) https://www.youtube.com/watch?v=AMQsC7M7sKs
Video: How To: Dumbbell Chest Press (ScottHermanFitness) https://www.youtube.com/watch?v=VmB1G1K7v94`.trim(),
    furtherReading: "Noteboom L, et al. 2024. Effects of bench press technique variations on musculoskeletal shoulder loads and potential injury risk https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full",
    picture: "bench-press.jpg",
  },
  {
    name: "Lateral Raise",
    muscleGroup: "Shoulders",
    measure: "reps",
    usesWeight: true,
    defaultReps: [12, 12, 12],
    primaryMuscles: ["front-delts", "rear-delts"],
    secondaryMuscles: ["traps"],
    instructions: `
1. Stand tall with a light dumbbell in each hand, arms at your sides.
2. Bend your elbows a little, and keep that bend the whole time.
3. Raise both arms out to the sides until your hands are about shoulder height.
4. Pause for a moment, then lower slowly.`.trim(),
    tips: `
1. Use less weight than you think you need. This one gets hard quickly.
2. If you have to swing to get the weights up, go lighter.
3. Keep your shoulders down, away from your ears.
4. Easier on your shoulders: turn your thumbs up and raise your arms slightly forward, as if making a wide V. This may feel better if your shoulders are sore. It works the front of your shoulders a little more and the sides a little less. See “Dumbbell Scaption Raise” under Links.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=kDqklk1ZESo",
    url: `
Dumbbell lateral raise (Muscle & Strength) https://www.muscleandstrength.com/exercises/dumbbell-lateral-raise.html
Lateral raise (American Council on Exercise) https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/
Shoulder conditioning program (American Academy of Orthopaedic Surgeons) https://www.orthoinfo.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/
Exercises for shoulder impingement (Hospital for Special Surgery) https://www.hss.edu/health-library/move-better/exercises-shoulder-impingement
Video: Scaption With Dumbbells (OrthoIndy) https://www.youtube.com/watch?v=v1Tn5yb29Ag
Video: Dumbbell Scaption Raise (The Active Life) https://www.youtube.com/watch?v=N3P7rp7bCYc`.trim(),
    furtherReading: `
Timmons MK, et al. 2016. Empty can exercise provokes more pain https://pubmed.ncbi.nlm.nih.gov/26577128/
Timmons MK, et al. 2013. Full can and empty can tests compared https://pubmed.ncbi.nlm.nih.gov/23473974/
Coratella G, et al. 2020. An electromyographic analysis of lateral raise variations https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819/
Kolber MJ, et al. 2014. Characteristics of shoulder impingement in the recreational weight-training population https://pubmed.ncbi.nlm.nih.gov/24077379/
Longo S, et al. 2017. Ultrasound evaluation of the subacromial space https://pubmed.ncbi.nlm.nih.gov/27776926/
Lawrence RL, et al. 2019. The impact of decreased scapulothoracic upward rotation on subacromial proximities https://pubmed.ncbi.nlm.nih.gov/30658048/
No relationship between the acromiohumeral distance and pain https://pmc.ncbi.nlm.nih.gov/articles/PMC7693267/
Beard DJ, et al. 2018. Placebo-controlled trial of shoulder decompression surgery https://pubmed.ncbi.nlm.nih.gov/29169668/
Smith BE, et al. 2017. Should exercises be painful? https://pubmed.ncbi.nlm.nih.gov/28596288/
Andersen LL, et al. 2011. Small daily amounts of resistance training https://pubmed.ncbi.nlm.nih.gov/21177034/`.trim(),
    picture: "lateral-raise.jpg",
  },
  {
    name: "Standing Curl",
    muscleGroup: "Biceps",
    measure: "reps",
    usesWeight: true,
    defaultReps: [12, 12, 12],
    primaryMuscles: ["biceps"],
    secondaryMuscles: ["forearms"],
    instructions: `
1. Stand with a dumbbell in each hand, arms down and palms facing forward.
2. Bend your elbows to bring the dumbbells up toward your shoulders.
3. Pause at the top.
4. Take about two seconds to lower them until your arms are straight again.`.trim(),
    tips: `
1. Only your forearms should move. Keep your upper arms still, beside your body.
2. Stand still. Leaning back means the weight is too heavy.
3. Lowering slowly is half the exercise, so don’t let the weights drop.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=PuaJzTatIJM",
    url: `
Standing dumbbell curl (Muscle & Strength) https://www.muscleandstrength.com/exercises/standing-dumbbell-curl.html
Biceps tendinopathy (E3 Rehab) https://e3rehab.com/biceps-tendinopathy/
Biceps tendinopathy (Stronger by Science) https://www.strongerbyscience.com/biceps-tendinopathy/
Video: Dumbbell Biceps Curl Explained (Physical Therapy First) https://www.youtube.com/watch?v=1TtyZ-WK_lQ`.trim(),
    furtherReading: `
Sato S, et al. 2021. Elbow joint angles in elbow flexor resistance training https://pubmed.ncbi.nlm.nih.gov/34616309/
Jukes C, et al. 2022. Challenging the mechanism of distal biceps tendon rupture https://pubmed.ncbi.nlm.nih.gov/36243942/
Attarieh P, et al. 2025. Preacher versus Bayesian cable curls https://pubmed.ncbi.nlm.nih.gov/40082069/`.trim(),
    picture: "standing-curl.jpg",
  },
  {
    name: "Tricep Kickback",
    muscleGroup: "Triceps",
    measure: "reps",
    usesWeight: true,
    defaultReps: [12, 12, 12],
    primaryMuscles: ["triceps"],
    secondaryMuscles: ["rear-delts"],
    instructions: `
1. Put one knee and the hand on the same side on a flat bench. Keep your other foot on the floor.
2. Hold a dumbbell in your free hand, with your back flat.
3. Bring your upper arm up beside your body and let your forearm hang down.
4. Straighten your arm behind you until it’s in line with your body.
5. Bend your elbow slowly to go back. Do all your reps, then switch sides.`.trim(),
    tips: `
1. Your upper arm stays still. Only your elbow bends.
2. A light dumbbell is plenty.
3. Look at the bench, so your neck stays in line with your back.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=6SS6K3lAwZ8",
    url: `
Dumbbell tricep kickback (Muscle & Strength) https://www.muscleandstrength.com/exercises/tricep-kickback.html
Best triceps exercises (American Council on Exercise) https://www.acefitness.org/certifiednewsarticle/1562/ace-study-identifies-best-triceps-exercises/
How to do triceps kickbacks (WebMD) https://www.webmd.com/fitness-exercise/how-to-do-triceps-kickbacks
Tricep kickbacks (Healthline) https://www.healthline.com/health/tricep-kickbacks
Single arm triceps kickback (Bodylastics) https://bodylastics.com/exercises/resistance-bands/triceps/single-arm-tricep-kickback`.trim(),
    furtherReading: "Serbest K, et al. 2026. Effects of dumbbell weight on the triceps kickback in women https://pubmed.ncbi.nlm.nih.gov/41222890/",
    picture: "tricep-kickback.jpg",
  },
  {
    name: "Squat",
    muscleGroup: "Quads",
    measure: "reps",
    usesWeight: true,
    defaultReps: [12, 12, 12],
    primaryMuscles: ["quads"],
    secondaryMuscles: ["glutes", "hamstrings", "lower-back"],
    instructions: `
1. Stand in front of a bench or a sturdy chair, with a dumbbell in each hand at your sides.
2. Set your feet about as wide as your shoulders, toes turned out slightly.
3. Bend your hips and knees together, as if you’re about to sit down.
4. Touch the bench lightly, without resting on it.
5. Push the floor away with your whole foot and stand up tall.`.trim(),
    tips: `
1. New to squats? Try it without dumbbells first.
2. Let your knees point the same way as your toes.
3. Keep your chest up and your heels on the floor.
4. If the bench is too low to reach with good form, put a firm cushion on it.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=v_c67Omje48",
    url: `
Dumbbell squat (Muscle & Strength) https://www.muscleandstrength.com/exercises/dumbbell-squat.html
Squats (Cleveland Clinic) https://health.clevelandclinic.org/proper-squat-form
Bodyweight squat (American Council on Exercise) https://www.acefitness.org/resources/everyone/exercise-library/135/goblet-squat/`.trim(),
    furtherReading: `
Fry AC, et al. 2003. Effect of knee position on hip and knee torques during the barbell squat https://pubmed.ncbi.nlm.nih.gov/14636100/
Kernozek TW, et al. 2018. Effects of anterior knee displacement during squatting on patellofemoral joint stress https://pubmed.ncbi.nlm.nih.gov/28422563/
Hartmann H, et al. 2013. Analysis of the load on the knee joint and vertebral column with changes in squatting depth https://pubmed.ncbi.nlm.nih.gov/23821469/
Straub RK, Powers CM. 2024. A biomechanical review of the squat exercise https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/
Alqahtani BS, Almalki HA. 2026. Effects of squat exercise variations https://pubmed.ncbi.nlm.nih.gov/43028583/`.trim(),
    picture: "squat.jpg",
  },
  {
    name: "Plank",
    muscleGroup: "Stomach",
    measure: "seconds",
    usesWeight: false,
    defaultReps: [30, 30, 30],
    primaryMuscles: ["abs"],
    secondaryMuscles: ["obliques", "lower-back"],
    instructions: `
1. Lie face down and rest on your forearms, elbows under your shoulders.
2. Tuck your toes under and lift your hips off the floor.
3. Make a straight line from your head to your heels.
4. Tighten your stomach, keep breathing, and hold.`.trim(),
    tips: `
1. When your hips start to sink, the set is over.
2. Look at the floor just in front of your hands.
3. Too hard? Rest your knees on the floor.
4. Too easy? Hold it longer.`.trim(),
    youtubeUrl: "https://www.youtube.com/watch?v=6LqqeBtFn9M",
    url: `
Exactly how to do a plank (Runner’s World) https://www.runnersworld.com/training/a28197735/how-to-do-a-plank/
Straight talk on planking (Harvard Health) https://www.health.harvard.edu/blog/straight-talk-on-planking-2019111318304
Front plank (American Council on Exercise) https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/
Video: Demonstration of a Forearm Plank (Hospital for Special Surgery) https://www.youtube.com/watch?v=3QZlgJ40LfU`.trim(),
    furtherReading: `
Lee BC, McGill SM. 2015. Effect of long-term isometric training on core/torso stiffness https://pubmed.ncbi.nlm.nih.gov/26010794/
Schoenfeld BJ, et al. 2014. Plank with a long lever and posterior tilt versus the traditional plank https://pubmed.ncbi.nlm.nih.gov/25325773/
Cortell-Tormo JM, et al. 2017. Influence of scapular position on the core musculature activation in the prone plank https://pubmed.ncbi.nlm.nih.gov/27787465/
Mendez-Rebolledo G, et al. 2021. Optimal activation ratio of the scapular muscles in closed kinetic chain shoulder exercises https://pubmed.ncbi.nlm.nih.gov/32831190/
Can EN, et al. 2024. Shoulder and scapular muscle activity during low and high plank variations https://pubmed.ncbi.nlm.nih.gov/37815235/`.trim(),
    picture: "plank.jpg",
  },
];

/** The routine that comes with them, in order. */
export const STARTER_ROUTINE = { name: 'Full Body', exercises: ["Squat", "Bench Press", "Lateral Raise", "Standing Curl", "Tricep Kickback", "Plank"] };

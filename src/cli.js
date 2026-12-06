import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { getDb, closeDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { analyticsService } from './services/analyticsService.js';
import { campusService } from './services/campusService.js';
import { courseDao } from './dao/courseDao.js';
import { examDao } from './dao/examDao.js';

async function runCli() {
  seedDatabase(getDb(), false);
  const rl = readline.createInterface({ input, output });

  console.log('\n=== Smart Campus CLI (Controller -> Service -> DAO -> Database) ===');
  let running = true;

  while (running) {
    console.log('\n1. View Students & ML Predictions');
    console.log('2. View Courses');
    console.log('3. View Exams & Results');
    console.log('4. View ML Model Metrics & Anomalies');
    console.log('5. Add New Student');
    console.log('6. Exit');

    const choice = (await rl.question('\nChoose an option (1-6): ')).trim();

    try {
      if (choice === '1') {
        const { students } = analyticsService.runFullMlPipeline();
        console.table(
          students.map((s) => ({
            ID: s.student_id,
            Roll: s.roll_number,
            Name: `${s.first_name} ${s.last_name}`,
            Dept: s.department,
            AttPct: s.attendance_pct,
            AvgScore: s.avg_score_pct,
            PredScore: s.ml.predictedScore,
            Risk: `${s.ml.riskTier} (${s.ml.riskProbability}%)`
          }))
        );
      } else if (choice === '2') {
        console.table(courseDao.findAll());
      } else if (choice === '3') {
        console.table(examDao.findAllExams());
      } else if (choice === '4') {
        const ml = analyticsService.runFullMlPipeline();
        console.log('\nModels:', JSON.stringify(ml.models, null, 2));
        console.log('\nDetected Anomalies:', ml.anomalies);
      } else if (choice === '5') {
        const firstName = await rl.question('First Name: ');
        const lastName = await rl.question('Last Name: ');
        const email = await rl.question('Email: ');
        const department = await rl.question('Department (CSE / AI & DS / ECE / IT): ');
        const year = await rl.question('Year (1-4): ');
        const rollNumber = await rl.question('Roll Number: ');
        const created = campusService.createStudent({
          firstName,
          lastName,
          email,
          department,
          year: Number(year),
          rollNumber
        });
        console.log('Student created:', created.roll_number, created.first_name, created.last_name);
      } else if (choice === '6') {
        running = false;
      } else {
        console.log('Invalid selection.');
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  }

  rl.close();
  closeDb();
}

runCli();

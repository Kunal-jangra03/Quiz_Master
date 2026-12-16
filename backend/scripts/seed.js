require('dotenv').config({ path: __dirname + '/../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Question = require('../models/Question');
const Test = require('../models/Test');
const Attempt = require('../models/Attempt');

const seedData = async () => {
  try {
    console.log('--- Starting Database Seeding ---');
    // Only connect if not already connected (e.g., when called from server.js)
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }


    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Question.deleteMany({}),
      Test.deleteMany({}),
      Attempt.deleteMany({}),
    ]);
    console.log('Cleared existing collections.');

    // 1. Create Users
    const salt = await bcrypt.genSalt(10);
    const studentPassHash = await bcrypt.hash('Student@12345', salt);
    const instructorPassHash = await bcrypt.hash('Instructor@12345', salt);
    const adminPassHash = await bcrypt.hash('Admin@12345', salt);

    const users = await User.create([
      {
        name: 'Alex Rivera (Student)',
        email: 'student@quizplatform.com',
        passwordHash: studentPassHash,
        role: 'student',
      },
      {
        name: 'Sarah Chen (Student 2)',
        email: 'student2@quizplatform.com',
        passwordHash: studentPassHash,
        role: 'student',
      },
      {
        name: 'Prof. David Vance (Instructor)',
        email: 'instructor@quizplatform.com',
        passwordHash: instructorPassHash,
        role: 'instructor',
      },
      {
        name: 'System Administrator',
        email: 'admin@quizplatform.com',
        passwordHash: adminPassHash,
        role: 'admin',
      },
    ]);

    const studentUser = users[0];
    const student2User = users[1];
    const instructorUser = users[2];
    const adminUser = users[3];

    console.log(`Created 4 users (Admin, Instructor, 2 Students).`);

    // 2. Create 20 High-Quality Questions
    const questionsData = [
      // Algorithms & Data Structures
      {
        topic: 'Algorithms',
        difficulty: 'easy',
        type: 'single',
        text: 'What is the time complexity of searching in a balanced Binary Search Tree (AVL / Red-Black) with N nodes?',
        options: [
          { id: 'A', text: 'O(N)' },
          { id: 'B', text: 'O(log N)' },
          { id: 'C', text: 'O(N log N)' },
          { id: 'D', text: 'O(1)' },
        ],
        correctOptionIds: ['B'],
        explanation: 'In a self-balancing binary search tree, the height is guaranteed to be O(log N), so search operations take O(log N) time.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Algorithms',
        difficulty: 'medium',
        type: 'single',
        text: 'Which sorting algorithm has the best worst-case time complexity among the following comparison sorts?',
        options: [
          { id: 'A', text: 'Quick Sort' },
          { id: 'B', text: 'Bubble Sort' },
          { id: 'C', text: 'Merge Sort' },
          { id: 'D', text: 'Selection Sort' },
        ],
        correctOptionIds: ['C'],
        explanation: 'Merge Sort guarantees O(N log N) worst-case time complexity, whereas Quick Sort can degrade to O(N^2) in its worst case.',
        marks: 2,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Data Structures',
        difficulty: 'medium',
        type: 'multiple',
        text: 'Which of the following data structures can be used to implement a Priority Queue efficiently?',
        options: [
          { id: 'A', text: 'Binary Heap' },
          { id: 'B', text: 'Fibonacci Heap' },
          { id: 'C', text: 'Simple FIFO Queue' },
          { id: 'D', text: 'Single Linked List without ordering' },
        ],
        correctOptionIds: ['A', 'B'],
        explanation: 'Binary Heaps and Fibonacci Heaps maintain the heap invariant allowing logarithmic insertion and deletion of the minimum/maximum element.',
        marks: 2,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Data Structures',
        difficulty: 'easy',
        type: 'single',
        text: 'What is the underlying data structure commonly used to implement recursion in computer programs?',
        options: [
          { id: 'A', text: 'Queue' },
          { id: 'B', text: 'Call Stack' },
          { id: 'C', text: 'Hash Table' },
          { id: 'D', text: 'Graph' },
        ],
        correctOptionIds: ['B'],
        explanation: 'Function calls and recursion utilize the system call stack (LIFO structure) to store stack frames with local variables and return addresses.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Algorithms',
        difficulty: 'hard',
        type: 'single',
        text: 'Dijkstra’s algorithm for Single-Source Shortest Path fails or produces incorrect results in which scenario?',
        options: [
          { id: 'A', text: 'Graphs with directed cycles' },
          { id: 'B', text: 'Graphs with negative weight edges' },
          { id: 'C', text: 'Dense graphs with many edges' },
          { id: 'D', text: 'Disconnected graphs' },
        ],
        correctOptionIds: ['B'],
        explanation: 'Dijkstras greedy choice property assumes edge weights are non-negative. For graphs with negative weights, Bellman-Ford must be used.',
        marks: 2,
        createdBy: instructorUser._id,
      },

      // Database Systems
      {
        topic: 'Database Systems',
        difficulty: 'medium',
        type: 'single',
        text: 'Which SQL normal form guarantees elimination of transitive functional dependencies on the primary key?',
        options: [
          { id: 'A', text: 'First Normal Form (1NF)' },
          { id: 'B', text: 'Second Normal Form (2NF)' },
          { id: 'C', text: 'Third Normal Form (3NF)' },
          { id: 'D', text: 'Boyce-Codd Normal Form (BCNF)' },
        ],
        correctOptionIds: ['C'],
        explanation: '3NF requires that a relation is in 2NF and that no non-prime attribute is transitively dependent on any candidate key.',
        marks: 1.5,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Database Systems',
        difficulty: 'hard',
        type: 'single',
        text: 'Which ANSI SQL transaction isolation level prevents Dirty Reads and Non-Repeatable Reads, but still permits Phantom Reads?',
        options: [
          { id: 'A', text: 'Read Uncommitted' },
          { id: 'B', text: 'Read Committed' },
          { id: 'C', text: 'Repeatable Read' },
          { id: 'D', text: 'Serializable' },
        ],
        correctOptionIds: ['C'],
        explanation: 'Repeatable Read locks rows read by the transaction, preventing dirty reads and non-repeatable reads, but may allow new rows inserted by other transactions (phantoms).',
        marks: 2,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Database Systems',
        difficulty: 'medium',
        type: 'multiple',
        text: 'Which of the following are ACID properties in database transaction management?',
        options: [
          { id: 'A', text: 'Atomicity' },
          { id: 'B', text: 'Consistency' },
          { id: 'C', text: 'Availability' },
          { id: 'D', text: 'Durability' },
        ],
        correctOptionIds: ['A', 'B', 'D'],
        explanation: 'ACID stands for Atomicity, Consistency, Isolation, Durability. Availability is part of the CAP theorem, not ACID.',
        marks: 2,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Database Systems',
        difficulty: 'easy',
        type: 'single',
        text: 'In MongoDB, which method is used to define indexes on a collection for optimizing query lookups?',
        options: [
          { id: 'A', text: 'collection.createIndex()' },
          { id: 'B', text: 'collection.addLookup()' },
          { id: 'C', text: 'collection.optimizeKeys()' },
          { id: 'D', text: 'collection.makeCursor()' },
        ],
        correctOptionIds: ['A'],
        explanation: 'createIndex() constructs an index on specified fields in MongoDB, drastically reducing scan times from COLLSCAN to IXSCAN.',
        marks: 1,
        createdBy: instructorUser._id,
      },

      // Web Development
      {
        topic: 'Web Development',
        difficulty: 'easy',
        type: 'single',
        text: 'Which HTTP status code signifies that a client request lacks valid authentication credentials for the requested resource?',
        options: [
          { id: 'A', text: '400 Bad Request' },
          { id: 'B', text: '401 Unauthorized' },
          { id: 'C', text: '403 Forbidden' },
          { id: 'D', text: '404 Not Found' },
        ],
        correctOptionIds: ['B'],
        explanation: '401 Unauthorized indicates that the request requires HTTP authentication or the provided credentials were invalid.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Web Development',
        difficulty: 'medium',
        type: 'single',
        text: 'What does the Same-Origin Policy (SOP) in modern web browsers restrict?',
        options: [
          { id: 'A', text: 'Scripts on one origin accessing DOM or network resources of another origin' },
          { id: 'B', text: 'Loading CSS stylesheets from external CDNs' },
          { id: 'C', text: 'Rendering images hosted on different domains' },
          { id: 'D', text: 'Running JavaScript asynchronous promises' },
        ],
        correctOptionIds: ['A'],
        explanation: 'SOP prevents scripts running in a browser from reading sensitive data from a different protocol, domain, or port unless CORS headers explicitly permit it.',
        marks: 1.5,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Web Development',
        difficulty: 'medium',
        type: 'multiple',
        text: 'Which of the following HTTP methods are considered idempotent by RFC 7231 specifications?',
        options: [
          { id: 'A', text: 'GET' },
          { id: 'B', text: 'PUT' },
          { id: 'C', text: 'DELETE' },
          { id: 'D', text: 'POST' },
        ],
        correctOptionIds: ['A', 'B', 'C'],
        explanation: 'GET, PUT, and DELETE are idempotent (executing them multiple times produces the same intended effect on the server state). POST is not idempotent.',
        marks: 2,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Web Development',
        difficulty: 'easy',
        type: 'single',
        text: 'In React, which hook is primarily used to manage side-effects such as subscriptions, network calls, or timers?',
        options: [
          { id: 'A', text: 'useState' },
          { id: 'B', text: 'useEffect' },
          { id: 'C', text: 'useContext' },
          { id: 'D', text: 'useReducer' },
        ],
        correctOptionIds: ['B'],
        explanation: 'useEffect allows functional React components to perform side-effects after the component renders.',
        marks: 1,
        createdBy: instructorUser._id,
      },

      // Computer Networks
      {
        topic: 'Computer Networks',
        difficulty: 'medium',
        type: 'single',
        text: 'Which transport layer protocol provides reliable, connection-oriented, ordered byte-stream delivery with congestion control?',
        options: [
          { id: 'A', text: 'UDP' },
          { id: 'B', text: 'TCP' },
          { id: 'C', text: 'ICMP' },
          { id: 'D', text: 'ARP' },
        ],
        correctOptionIds: ['B'],
        explanation: 'TCP (Transmission Control Protocol) establishes a 3-way handshake, sequence numbers, acknowledgements, and congestion windows for reliable transfer.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Computer Networks',
        difficulty: 'easy',
        type: 'single',
        text: 'At which OSI reference model layer does an IP Router operate to forward packets across subnetworks?',
        options: [
          { id: 'A', text: 'Layer 1: Physical' },
          { id: 'B', text: 'Layer 2: Data Link' },
          { id: 'C', text: 'Layer 3: Network' },
          { id: 'D', text: 'Layer 4: Transport' },
        ],
        correctOptionIds: ['C'],
        explanation: 'Routers operate at Layer 3 (Network Layer) using logical IP addresses to forward packets across networks.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Computer Networks',
        difficulty: 'hard',
        type: 'single',
        text: 'During the TCP three-way handshake, what flags are set in the second packet sent from the server to the client?',
        options: [
          { id: 'A', text: 'SYN only' },
          { id: 'B', text: 'SYN and ACK' },
          { id: 'C', text: 'ACK only' },
          { id: 'D', text: 'FIN and ACK' },
        ],
        correctOptionIds: ['B'],
        explanation: 'The handshake sequence is: Client -> Server: SYN; Server -> Client: SYN-ACK; Client -> Server: ACK.',
        marks: 2,
        createdBy: instructorUser._id,
      },

      // Operating Systems
      {
        topic: 'Operating Systems',
        difficulty: 'medium',
        type: 'multiple',
        text: 'Which of the following conditions must hold simultaneously for a Deadlock to occur (Coffman Conditions)?',
        options: [
          { id: 'A', text: 'Mutual Exclusion' },
          { id: 'B', text: 'Hold and Wait' },
          { id: 'C', text: 'No Preemption' },
          { id: 'D', text: 'Circular Wait' },
        ],
        correctOptionIds: ['A', 'B', 'C', 'D'],
        explanation: 'All four Coffman conditions (Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait) must hold concurrently for deadlock.',
        marks: 2.5,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Operating Systems',
        difficulty: 'easy',
        type: 'single',
        text: 'What is the term for a state when a CPU is continuously swapping memory pages back and forth from disk rather than executing instructions?',
        options: [
          { id: 'A', text: 'Starvation' },
          { id: 'B', text: 'Thrashing' },
          { id: 'C', text: 'Pipelining' },
          { id: 'D', text: 'Context Switching' },
        ],
        correctOptionIds: ['B'],
        explanation: 'Thrashing occurs when the system spends more time paging (swapping pages between RAM and swap space) than executing processes.',
        marks: 1,
        createdBy: instructorUser._id,
      },

      // Aptitude & Software Engineering
      {
        topic: 'Software Engineering',
        difficulty: 'easy',
        type: 'single',
        text: 'In the SOLID design principles, what does the letter "O" represent?',
        options: [
          { id: 'A', text: 'Object-Oriented Integrity' },
          { id: 'B', text: 'Open/Closed Principle' },
          { id: 'C', text: 'Optimal Cohesion' },
          { id: 'D', text: 'Output Decoupling' },
        ],
        correctOptionIds: ['B'],
        explanation: 'The Open/Closed Principle states that software entities (classes, modules, functions) should be open for extension, but closed for modification.',
        marks: 1,
        createdBy: instructorUser._id,
      },
      {
        topic: 'Aptitude',
        difficulty: 'medium',
        type: 'single',
        text: 'If a train traveling at 72 km/h crosses a 200m long platform in 25 seconds, what is the length of the train?',
        options: [
          { id: 'A', text: '250 meters' },
          { id: 'B', text: '300 meters' },
          { id: 'C', text: '350 meters' },
          { id: 'D', text: '400 meters' },
        ],
        correctOptionIds: ['B'],
        explanation: 'Speed = 72 * (5/18) = 20 m/s. Total distance in 25s = 20 * 25 = 500m. Train length = Total distance - Platform length = 500 - 200 = 300 meters.',
        marks: 2,
        createdBy: instructorUser._id,
      },
    ];

    const questions = await Question.insertMany(questionsData);
    console.log(`Created ${questions.length} questions across multiple domains.`);

    // 3. Create a 20-Question Published Mock Test
    const section1QIds = questions.slice(0, 10).map((q) => q._id);
    const section2QIds = questions.slice(10, 20).map((q) => q._id);

    const publishedTest = await Test.create({
      title: 'Full-Stack Software Engineering & Computer Science Mock Test',
      description:
        'A comprehensive assessment covering Algorithms, Data Structures, Database Systems, Web Engineering, Computer Networks, and Operating Systems. Live timer with negative marking.',
      durationMins: 30,
      marksPerQuestion: 1.5,
      negativeMarks: 0.5,
      shuffle: false,
      sections: [
        {
          name: 'Section 1: Core CS & Algorithms',
          questionIds: section1QIds,
        },
        {
          name: 'Section 2: Web Engineering, Systems & Aptitude',
          questionIds: section2QIds,
        },
      ],
      status: 'published',
      createdBy: instructorUser._id,
      opensAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // opened yesterday
      closesAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // closes in 30 days
    });

    console.log(`Created Published Test: "${publishedTest.title}" with 20 questions.`);

    // 4. Create a Draft Test
    await Test.create({
      title: 'Advanced System Architecture & Cloud Native Principles (Upcoming)',
      description: 'Draft mock test for advanced distributed systems and microservices design patterns.',
      durationMins: 45,
      marksPerQuestion: 2,
      negativeMarks: 0.66,
      sections: [
        {
          name: 'Section 1: Distributed Systems',
          questionIds: section1QIds.slice(0, 5),
        },
      ],
      status: 'draft',
      createdBy: instructorUser._id,
    });
    console.log('Created draft test.');

    // 5. Seed a completed attempt for Student 2 to establish baseline leaderboard & charts
    const student2Answers = questions.map((q, idx) => {
      // Make student 2 score high (16 correct, 2 incorrect, 2 unanswered)
      if (idx < 16) {
        return {
          questionId: q._id,
          selectedOptionIds: q.correctOptionIds,
          markedForReview: false,
        };
      } else if (idx < 18) {
        // wrong answer
        return {
          questionId: q._id,
          selectedOptionIds: [q.options[0].id === q.correctOptionIds[0] ? q.options[1].id : q.options[0].id],
          markedForReview: true,
        };
      } else {
        // unanswered
        return {
          questionId: q._id,
          selectedOptionIds: [],
          markedForReview: false,
        };
      }
    });

    // Use grading service to score student 2 attempt
    const { gradeAttempt } = require('../services/gradingService');
    const graded = gradeAttempt(student2Answers, questions, publishedTest.negativeMarks);

    await Attempt.create({
      testId: publishedTest._id,
      userId: student2User._id,
      startedAt: new Date(Date.now() - 40 * 60 * 1000),
      endsAt: new Date(Date.now() - 10 * 60 * 1000),
      answers: student2Answers,
      status: 'submitted',
      score: graded.score,
      maxScore: graded.maxScore,
      percentage: graded.percentage,
      correctCount: graded.correctCount,
      incorrectCount: graded.incorrectCount,
      unansweredCount: graded.unansweredCount,
      topicStats: graded.topicStats,
      tabSwitches: 1,
      tabSwitchEvents: [{ timestamp: new Date(Date.now() - 25 * 60 * 1000), reason: 'visibility_change' }],
      submittedAt: new Date(Date.now() - 15 * 60 * 1000),
    });

    console.log(`Seeded completed attempt for ${student2User.name} with score: ${graded.score}/${graded.maxScore}`);

    console.log('--- Database Seeding Complete ---');
    console.log('Demo Credentials:');
    console.log('  Student:    student@quizplatform.com    / Student@12345');
    console.log('  Student 2:  student2@quizplatform.com   / Student@12345');
    console.log('  Instructor: instructor@quizplatform.com / Instructor@12345');
    console.log('  Admin:      admin@quizplatform.com      / Admin@12345');
    console.log('---------------------------------');

    if (process.env.SEED_EXIT !== 'false') {
      await disconnectDB();
      process.exit(0);
    }
  } catch (error) {
    console.error('Seeding Error:', error);
    if (process.env.SEED_EXIT !== 'false') {
      process.exit(1);
    }
  }
};

if (require.main === module) {
  process.env.SEED_EXIT = 'true';
  seedData();
}

module.exports = seedData;

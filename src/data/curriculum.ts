import type { BranchKey, ProgrammeElective, Subject, SubjectCategory, SyllabusUnit } from '../types/portal';

export const OFFICIAL_CSE_SCHEME_PDF = '/assets/aistudio/B.Tech_CSE_Scheme_2024_dca61152.pdf';

interface RawSubject {
  subname: string;
  credit: number;
  code?: string;
  ltp?: string;
  note?: string;
}

/**
 * Official MANIT Bhopal B.Tech. Scheme (2024 admitted batch onwards)
 * for First Year (Sem 1–2) and CSE (Sem 3–8) from B.Tech_CSE_Scheme_2024.pdf,
 * plus ECE & MDS curricula.
 */
export const RAW_MANIT_CURRICULUM: Record<BranchKey, Record<number, RawSubject[]>> = {
  FIRSTYEAR: {
    1: [
      { subname: 'Mathematics I', credit: 4, code: 'MTH 24101', ltp: '3-1-0' },
      { subname: 'Physics', credit: 3, code: 'PHY 24102', ltp: '3-0-0', note: 'Paired with CHY 24107 for Sections F–J' },
      { subname: 'Engineering Mechanics', credit: 4, code: 'CE 24103', ltp: '3-1-0', note: 'Paired with EE 24108 for Sections F–J' },
      { subname: 'Engineering Graphics', credit: 1, code: 'ME 24104', ltp: '1-0-0', note: 'Paired with ME 24109 for Sections F–J' },
      { subname: 'Computer Programming & Problem Solving', credit: 2, code: 'CSE 24105', ltp: '2-0-0', note: 'Paired with CHY 24110 for Sections F–J' },
      { subname: 'Communication Skill', credit: 1, code: 'HUM 24106', ltp: '1-0-0', note: 'Paired with BSE 24111 (2 Cr) for Sections F–J' },
      { subname: 'Engineering Mechanics Laboratory', credit: 1, code: 'CE 24121', ltp: '0-0-2', note: 'Paired with EE 24125 for Sections F–J' },
      { subname: 'Physics Laboratory', credit: 1, code: 'PHY 24122', ltp: '0-0-2', note: 'Paired with CHY 24126 for Sections F–J' },
      { subname: 'Engineering Graphics Laboratory', credit: 1, code: 'ME 24123', ltp: '0-0-2', note: 'Paired with ME 24127 for Sections F–J' },
      { subname: 'Computer Programming Laboratory', credit: 1, code: 'CSE 24124', ltp: '0-0-2', note: 'Paired with HUM 24128 for Sections F–J' },
      { subname: 'Physical Education / Life Skill Management', credit: 1, code: 'SAS 24141', ltp: '0-0-2', note: 'Paired with SAS 24142 (NSS/Yoga) for Sections F–J' },
    ],
    2: [
      { subname: 'Mathematics II', credit: 4, code: 'MTH 24102', ltp: '3-1-0' },
      { subname: 'Engineering Chemistry', credit: 3, code: 'CHY 24107', ltp: '3-0-0', note: 'Paired with PHY 24102 for Sections F–J' },
      { subname: 'Basic Electrical & Electronics Engineering', credit: 4, code: 'EE 24108', ltp: '3-1-0', note: 'Paired with CE 24103 for Sections F–J' },
      { subname: 'Manufacturing Science', credit: 1, code: 'ME 24109', ltp: '1-0-0', note: 'Paired with ME 24104 for Sections F–J' },
      { subname: 'Environmental Science', credit: 2, code: 'CHY 24110', ltp: '2-0-0', note: 'Paired with CSE 24105 for Sections F–J' },
      { subname: 'Biology for Engineers', credit: 2, code: 'BSE 24111', ltp: '2-0-0', note: 'Paired with HUM 24106 (1 Cr) for Sections F–J' },
      { subname: 'Engineering Chemistry Lab', credit: 1, code: 'CHY 24125', ltp: '0-0-2', note: 'Paired with PHY 24121 for Sections F–J' },
      { subname: 'Basic Electrical & Electronics Engineering Laboratory', credit: 1, code: 'EE 24126', ltp: '0-0-2', note: 'Paired with CE 24122 for Sections F–J' },
      { subname: 'Manufacturing Science Laboratory', credit: 1, code: 'ME 24127', ltp: '0-0-2', note: 'Paired with ME 24123 for Sections F–J' },
      { subname: 'Language Laboratory', credit: 1, code: 'HUM 24128', ltp: '0-0-2', note: 'Paired with CSE 24124 for Sections F–J' },
      { subname: 'NSS / Yoga', credit: 1, code: 'SAS 24143', ltp: '0-0-2', note: 'Paired with SAS 24144 for Sections F–J' },
    ],
  },
  CSE: {
    3: [
      { subname: 'Discrete Mathematics', credit: 4, code: 'CSE 24231', ltp: '3-1-0' },
      { subname: 'Fundamental of Design Methods', credit: 3, code: 'ME 24252', ltp: '3-0-0' },
      { subname: 'Data Structures', credit: 3, code: 'CSE 24211', ltp: '3-0-0' },
      { subname: 'Data Base Management Systems', credit: 3, code: 'CSE 24212', ltp: '3-0-0', note: 'Also offered as Minor-1 (3 Cr)' },
      { subname: 'Principles of Programming Languages', credit: 3, code: 'CSE 24213', ltp: '3-0-0' },
      { subname: 'Digital Circuit Design', credit: 3, code: 'CSE 24214', ltp: '3-0-0' },
      { subname: 'Data Structures Lab', credit: 1, code: 'CSE 24215', ltp: '0-0-2' },
      { subname: 'Data Base Management Systems Lab', credit: 1, code: 'CSE 24216', ltp: '0-0-2' },
      { subname: 'Principles of Programming Languages Lab', credit: 1, code: 'CSE 24217', ltp: '0-0-2' },
      { subname: 'Professional Practices', credit: 2, code: 'CSE 24218', ltp: '0-2-0' },
    ],
    4: [
      { subname: 'Fundamentals of Entrepreneurship', credit: 3, code: 'HUM 24251', ltp: '3-0-0' },
      { subname: 'Software Engineering', credit: 3, code: 'CSE 24221', ltp: '3-0-0' },
      { subname: 'Computer System Organization', credit: 3, code: 'CSE 24222', ltp: '3-0-0', note: 'Also offered as Minor-2 (3 Cr)' },
      { subname: 'Theory of Computation', credit: 3, code: 'CSE 24223', ltp: '3-0-0' },
      { subname: 'Data Communication', credit: 3, code: 'CSE 24224', ltp: '3-0-0' },
      { subname: 'Algorithm Design & Analysis', credit: 3, code: 'CSE 24225', ltp: '3-0-0' },
      { subname: 'Algorithm Design & Analysis Lab', credit: 1, code: 'CSE 24226', ltp: '0-0-2' },
      { subname: 'Digital Circuit Design & Computer System Organization Lab', credit: 1, code: 'CSE 24227', ltp: '0-0-2' },
      { subname: 'Project Phase 1', credit: 2, code: 'CSE 24228', ltp: '0-0-4' },
    ],
    5: [
      { subname: 'Artificial Intelligence', credit: 3, code: 'CSE 24310', ltp: '3-0-0' },
      { subname: 'Data Warehousing & Mining', credit: 3, code: 'CSE 24311', ltp: '3-0-0' },
      { subname: 'Operating Systems', credit: 3, code: 'CSE 24312', ltp: '3-0-0', note: 'Also offered as Minor-3 (3 Cr)' },
      { subname: 'Statistical Models for Data Interpretation and Analysis', credit: 3, code: 'CSE 24313', ltp: '3-0-0' },
      { subname: 'Computer Networks', credit: 3, code: 'CSE 24314', ltp: '3-0-0' },
      { subname: 'Departmental Elective-1(A)', credit: 3, code: 'CSE 24xxx', ltp: '3-0-0', note: 'Choose from Group-A III Year Electives (CSE 24351–24359)' },
      { subname: 'Artificial Intelligence and Data Warehousing & Mining Lab', credit: 1, code: 'CSE 24315', ltp: '0-0-2' },
      { subname: 'Operating Systems Lab', credit: 1, code: 'CSE 24316', ltp: '0-0-2' },
      { subname: 'Computer Networks Lab', credit: 1, code: 'CSE 24317', ltp: '0-0-2' },
      { subname: 'Internship / Industrial Training', credit: 1, code: 'CSE 24318', ltp: '0-0-0' },
      { subname: 'Project Phase 2', credit: 2, code: 'CSE 24319', ltp: '0-0-4' },
    ],
    6: [
      { subname: 'Engineering Management', credit: 3, code: 'ME 24351', ltp: '3-0-0' },
      { subname: 'Network & System Securities', credit: 3, code: 'CSE 24321', ltp: '3-0-0' },
      { subname: 'Compiler Design', credit: 3, code: 'CSE 24322', ltp: '3-0-0' },
      { subname: 'Machine Learning', credit: 3, code: 'CSE 24323', ltp: '3-0-0', note: 'Also offered as Minor-4 (3 Cr)' },
      { subname: 'Departmental Elective-2(A)', credit: 3, code: 'CSE 24xxx', ltp: '3-0-0', note: 'Choose from Group-A III Year Electives (CSE 24351–24359)' },
      { subname: 'Machine Learning Lab', credit: 1, code: 'CSE 24324', ltp: '0-0-2' },
      { subname: 'Compiler Design Lab', credit: 1, code: 'CSE 24325', ltp: '0-0-2' },
      { subname: 'Network & System Securities Lab', credit: 1, code: 'CSE 24326', ltp: '0-0-2' },
      { subname: 'Project Phase 3', credit: 2, code: 'CSE 24327', ltp: '0-0-4' },
    ],
    7: [
      { subname: 'Engineering Economics and IPR', credit: 3, code: 'HUM 24451', ltp: '3-0-0' },
      { subname: 'Computer Vision & Image Processing', credit: 3, code: 'CSE 24411', ltp: '3-0-0', note: 'Minor-5 candidate (3 Cr)' },
      { subname: 'Programme Elective-3(A)', credit: 3, code: 'CSE 24xxx', ltp: '3-0-0', note: 'Choose from Group-A IV Year Electives (CSE 24451–24468)' },
      { subname: 'Programme Elective-4(A)', credit: 3, code: 'CSE 24xxx', ltp: '3-0-0', note: 'Choose from Group-A IV Year Electives (CSE 24451–24468)' },
      { subname: 'Open Elective-1(C)', credit: 3, code: 'xxx 24xxx', ltp: '3-0-0', note: 'Based on student selection' },
      { subname: 'Computer Vision & Image Processing Lab', credit: 1, code: 'CSE 24412', ltp: '0-0-2' },
      { subname: 'Project Phase 4', credit: 2, code: 'CSE 24413', ltp: '0-0-4' },
      { subname: 'Industrial / Field Training', credit: 1, code: 'CSE 24414', ltp: '0-0-2' },
    ],
    8: [
      { subname: 'Programme Elective-5(A) (NPTEL/SWAYAM)', credit: 3, code: 'xxxxx', ltp: '3-0-0', note: 'NPTEL/SWAYAM Courses Only' },
      { subname: 'Programme Elective-6(A) (NPTEL/SWAYAM)', credit: 3, code: 'xxxxx', ltp: '3-0-0', note: 'NPTEL/SWAYAM Courses Only' },
      { subname: 'Internship / Project Phase 5', credit: 8, code: 'CSE 24421', ltp: '0-0-16' },
      { subname: 'General Proficiency', credit: 1, code: 'CSE 24422', ltp: '0-0-0' },
    ],
  },
  ECE: {
    3: [
      { subname: 'Network Analysis and Synthesis', credit: 3 },
      { subname: 'Digital Circuit Design', credit: 3 },
      { subname: 'Electronic Circuits and Devices', credit: 3 },
      { subname: 'Signals & Systems', credit: 3 },
      { subname: 'Professional Practices', credit: 2 },
      { subname: 'Fundamental of Design Methods', credit: 3 },
      { subname: 'Applied Numerical Methods', credit: 4 },
      { subname: 'Network Lab', credit: 1 },
      { subname: 'Digital Ckt Design Lab', credit: 1 },
      { subname: 'Electronics Circuit Lab', credit: 1 },
    ],
    4: [
      { subname: 'Fundamentals of Entrepreneurship', credit: 3 },
      { subname: 'Digital Signal Processing', credit: 3 },
      { subname: 'Linear Integrated Circuits', credit: 3 },
      { subname: 'Microprocessors and Microcontrollers', credit: 3 },
      { subname: 'EM Fields and Transmission Lines', credit: 3 },
      { subname: 'Electronic Instrumentation and Measurement', credit: 3 },
      { subname: 'Linear Integrated Circuits Lab', credit: 1 },
      { subname: 'Microprocessors and Micro Controllers Lab', credit: 1 },
      { subname: 'Digital Signal Processing Lab', credit: 1 },
      { subname: 'Project Based Lab 1', credit: 1 },
    ],
    5: [
      { subname: 'Data Structures and Algorithm', credit: 4 },
      { subname: 'Information Theory and Coding', credit: 4 },
      { subname: 'Control Systems', credit: 3 },
      { subname: 'Communication Systems', credit: 3 },
      { subname: 'VLSI Design', credit: 3 },
      { subname: 'Departmental Elective-1(A)', credit: 3 },
      { subname: 'Communication Systems Lab', credit: 1 },
      { subname: 'Control and Instrumentation Lab', credit: 1 },
      { subname: 'VLSI Design Lab', credit: 1 },
      { subname: 'Internship / Industrial Training', credit: 1 },
    ],
    6: [
      { subname: 'Engineering Management', credit: 3 },
      { subname: 'Digital Image Processing', credit: 4 },
      { subname: 'Optical Communication', credit: 3 },
      { subname: 'Microwave Engineering', credit: 3 },
      { subname: 'Departmental Elective-2(A)', credit: 3 },
      { subname: 'Digital Image Processing Lab', credit: 1 },
      { subname: 'Optical Communication Lab', credit: 1 },
      { subname: 'Microwave Engineering Lab', credit: 1 },
      { subname: 'Project-1', credit: 1 },
    ],
    7: [
      { subname: 'Engineering Economics and IPR', credit: 3 },
      { subname: 'RF and Antenna Design', credit: 3 },
      { subname: 'Departmental Elective-3(A)', credit: 3 },
      { subname: 'Departmental Elective-4(A)', credit: 3 },
      { subname: 'Open Elective-1(C)', credit: 3 },
      { subname: 'RF & Antenna Lab', credit: 1 },
      { subname: 'Project Based Lab-2', credit: 2 },
      { subname: 'Industrial/Field Training', credit: 1 },
    ],
    8: [
      { subname: 'Departmental Elective-5 (A) (NPTEL/SWAYAM)', credit: 3 },
      { subname: 'Departmental Elective-6 (A) (NPTEL/SWAYAM)', credit: 3 },
      { subname: 'Internship/Project 2', credit: 8 },
      { subname: 'General Proficiency', credit: 1 },
    ],
  },
  MDS: {
    3: [
      { subname: 'Fundamentals of Entrepreneurship', credit: 3 },
      { subname: 'Discrete Mathematics', credit: 3 },
      { subname: 'Modern Algebra', credit: 3 },
      { subname: 'Computer Architecture', credit: 3 },
      { subname: 'Operating System', credit: 3 },
      { subname: 'Data Structures & Algorithms', credit: 4 },
      { subname: 'Programming Lab in JAVA', credit: 2 },
      { subname: 'Professional Practices', credit: 2 },
    ],
    4: [
      { subname: 'Fundamental of Design Methods', credit: 3 },
      { subname: 'Probability & Statistics', credit: 3 },
      { subname: 'Linear Algebra', credit: 3 },
      { subname: 'Analysis and Design of Algorithms', credit: 3 },
      { subname: 'Database Management System', credit: 3 },
      { subname: 'Computer Networks', credit: 3 },
      { subname: 'Programming Lab in Python', credit: 2 },
      { subname: 'Project Based Lab-I (Design)', credit: 2 },
    ],
    5: [
      { subname: 'Statistical Data Analysis', credit: 3 },
      { subname: 'Numerical Analysis', credit: 3 },
      { subname: 'Cryptography', credit: 3 },
      { subname: 'Object Oriented Programming C++', credit: 3 },
      { subname: 'Artificial Intelligence & Neural Networks', credit: 3 },
      { subname: 'Programme Elective-1(A)', credit: 3 },
      { subname: 'Programming Lab in C++', credit: 2 },
      { subname: 'Project Lab (Development)', credit: 2 },
      { subname: 'Internship/Industrial Training', credit: 2 },
    ],
    6: [
      { subname: 'Engineering Management', credit: 3 },
      { subname: 'Optimization Techniques', credit: 3 },
      { subname: 'Graph Theory and Algorithms', credit: 3 },
      { subname: 'Machine Learning', credit: 3 },
      { subname: 'Data Mining & Predictive Data Analysis', credit: 3 },
      { subname: 'Programme Elective-2(A)', credit: 3 },
      { subname: 'Programming Lab in Tableau/ MATLAB', credit: 3 },
      { subname: 'Project based Learning: Implementation', credit: 2 },
    ],
    7: [
      { subname: 'Engineering Economics and IPR', credit: 3 },
      { subname: 'Deep Learning', credit: 3 },
      { subname: 'Programme Elective-3(A)', credit: 3 },
      { subname: 'Programme Elective-4(A)', credit: 3 },
      { subname: 'Open Elective-1(C)', credit: 3 },
      { subname: 'Lab-1', credit: 1 },
      { subname: 'Project Based Lab-2', credit: 2 },
      { subname: 'Industrial/Field Training', credit: 2 },
    ],
    8: [
      { subname: 'Major Project', credit: 8 },
      { subname: 'General Proficiency', credit: 1 },
      { subname: 'Programme Elective-5(A)', credit: 3 },
      { subname: 'Programme Elective-6(A)', credit: 3 },
    ],
  },
};

function inferCategory(name: string): SubjectCategory {
  const lower = name.toLowerCase();
  if (lower.includes('lab') || lower.includes('laboratory')) return 'Lab';
  if (lower.includes('project')) return 'Project';
  if (lower.includes('elective')) return 'Elective';
  if (lower.includes('internship') || lower.includes('training') || lower.includes('proficiency') || lower.includes('nss')) {
    return 'Training';
  }
  return 'Theory';
}

export const CSE_PROGRAMME_ELECTIVES_III_YEAR: ProgrammeElective[] = [
  { code: 'CSE 24351', name: 'Advanced Computer Architecture', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24352', name: 'Computer Graphics', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24353', name: 'UNIX Internals & Shell Programming', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24354', name: 'Randomized Algorithms', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24355', name: 'Object-Oriented Design & Modelling', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24356', name: 'Cybercrime and Information Warfare', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24357', name: 'Advanced Data Structures', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24358', name: 'Data Science', year: 'III Year', slots: '1(A) & 2(A)' },
  { code: 'CSE 24359', name: 'Cryptography', year: 'III Year', slots: '1(A) & 2(A)' },
];

export const CSE_PROGRAMME_ELECTIVES_IV_YEAR: ProgrammeElective[] = [
  { code: 'CSE 24451', name: 'Parallel Algorithms', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24452', name: 'Ethical Hacking', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24453', name: 'Big Data Technologies', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24454', name: 'Internet of Things', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24455', name: 'Web Search and IR', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24456', name: 'TCP/IP and Web Technology', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24457', name: 'Computer Vision', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24458', name: 'Mobile Computing', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24459', name: 'Information Theory & Coding', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24460', name: 'Distributed System', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24461', name: 'High Performance Computing', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24462', name: 'Embedded Systems', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24463', name: 'Natural Language Processing', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24464', name: 'Quantum Computing', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24465', name: 'Optimization Techniques', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24466', name: 'Software Testing', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24467', name: 'Wireless Networks', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'CSE 24468', name: 'Biometrics', year: 'IV Year', slots: '3(A)–6(A)' },
  { code: 'NPTEL/SWAYAM', name: 'NPTEL / SWAYAM Courses offered by the department', year: 'IV Year', slots: '5(A) & 6(A)' },
];

const SPECIFIC_SYLLABI: Record<string, SyllabusUnit[]> = {
  'Mathematics I': [
    { unit: 1, title: 'Differential Calculus', topics: ['Successive differentiation', 'Leibniz theorem', 'Taylor and Maclaurin series', 'Curvature and asymptotes'] },
    { unit: 2, title: 'Multivariable Calculus', topics: ['Partial derivatives', 'Euler theorem on homogeneous functions', 'Jacobians', 'Maxima and minima with Lagrange multipliers'] },
    { unit: 3, title: 'Integral Calculus', topics: ['Beta and Gamma functions', 'Double and triple integrals', 'Change of order of integration', 'Surface area and volume'] },
    { unit: 4, title: 'Vector Calculus', topics: ['Gradient, divergence, and curl', 'Line and surface integrals', 'Green, Stokes, and Gauss divergence theorems'] },
  ],
  'Data Structures': [
    { unit: 1, title: 'Arrays, Stacks & Queues', topics: ['Asymptotic complexity', 'Sparse matrices', 'Infix to postfix conversion', 'Circular and priority queues'] },
    { unit: 2, title: 'Linked Lists & Trees', topics: ['Singly, doubly, circular lists', 'Binary tree traversals', 'BST and AVL balancing', 'B-trees and B+ trees'] },
    { unit: 3, title: 'Graphs & Traversals', topics: ['Adjacency matrix and list', 'BFS and DFS applications', 'Topological sorting', 'Minimum spanning trees (Kruskal, Prim)'] },
    { unit: 4, title: 'Sorting, Searching & Hashing', topics: ['Merge sort, Quick sort, Heap sort', 'Hash functions and collision resolution', 'Open addressing vs chaining'] },
  ],
  'Data Base Management Systems': [
    { unit: 1, title: 'Relational Model & ER Design', topics: ['ER/EER diagrams', 'Relational algebra and calculus', 'Key constraints and schema mapping'] },
    { unit: 2, title: 'SQL & Normalization', topics: ['Complex SQL joins and subqueries', 'Functional dependencies', '1NF, 2NF, 3NF, BCNF decomposition'] },
    { unit: 3, title: 'Indexing & Query Processing', topics: ['B+ tree indexing', 'Query optimization cost models', 'Static and dynamic hashing'] },
    { unit: 4, title: 'Transactions & Concurrency', topics: ['ACID properties', 'Serializability and recoverability', 'Two-phase locking (2PL)', 'ARIES recovery'] },
  ],
  'Operating Systems': [
    { unit: 1, title: 'Processes & CPU Scheduling', topics: ['Process states and PCB', 'Threads and multithreading models', 'FCFS, SJF, RR, MLFQ scheduling'] },
    { unit: 2, title: 'Synchronization & Deadlocks', topics: ['Mutex, semaphores, monitors', 'Classical IPC problems', 'Banker algorithm and deadlock recovery'] },
    { unit: 3, title: 'Memory Management', topics: ['Paging and segmentation', 'TLB and multi-level page tables', 'Page replacement (LRU, Optimal, Clock)', 'Thrashing'] },
    { unit: 4, title: 'File Systems & Storage', topics: ['Directory structures and inode allocation', 'Disk scheduling algorithms', 'Virtual file systems and journaling'] },
  ],
  'Computer Networks': [
    { unit: 1, title: 'Physical & Data Link Layer', topics: ['OSI & TCP/IP models', 'Framing, error detection (CRC)', 'Sliding window protocols', 'CSMA/CD and Ethernet'] },
    { unit: 2, title: 'Network Layer & Routing', topics: ['IPv4/IPv6 addressing and CIDR', 'NAT and ARP', 'Dijkstra link-state & Bellman-Ford distance-vector', 'BGP'] },
    { unit: 3, title: 'Transport Layer', topics: ['UDP vs TCP', 'Three-way handshake', 'Flow and congestion control (AIMD, Slow Start)'] },
    { unit: 4, title: 'Application Layer', topics: ['DNS resolution', 'HTTP/HTTPS and REST fundamentals', 'SMTP, FTP, and TLS basics'] },
  ],
  'Algorithm Design & Analysis': [
    { unit: 1, title: 'Asymptotics & Recurrences', topics: ['Master theorem', 'Substitution and recursion tree methods', 'Divide and conquer paradigm'] },
    { unit: 2, title: 'Greedy Algorithms', topics: ['Activity selection', 'Huffman coding', 'Fractional knapsack', 'Dijkstra shortest paths'] },
    { unit: 3, title: 'Dynamic Programming', topics: ['0/1 Knapsack', 'LCS and Matrix Chain Multiplication', 'Floyd-Warshall all-pairs shortest path'] },
    { unit: 4, title: 'Backtracking & NP-Completeness', topics: ['N-Queens and Branch & Bound', 'P, NP, NP-Hard, NP-Complete reductions', 'Approximation algorithms'] },
  ],
  'Theory of Computation': [
    { unit: 1, title: 'Finite Automata & Regular Languages', topics: ['DFA, NFA, epsilon-NFA equivalence', 'Regular expressions', 'Pumping lemma', 'Myhill-Nerode theorem'] },
    { unit: 2, title: 'Context-Free Grammars & PDA', topics: ['CFG simplification and CNF/GNF', 'Pushdown automata', 'Closure properties of CFLs'] },
    { unit: 3, title: 'Turing Machines', topics: ['Deterministic and non-deterministic TM', 'Church-Turing thesis', 'TM variants and enumerators'] },
    { unit: 4, title: 'Decidability & Complexity', topics: ['Halting problem', 'Rice theorem', 'Post correspondence problem', 'Reducibility'] },
  ],
  'Machine Learning': [
    { unit: 1, title: 'Supervised Regression & Classification', topics: ['Linear and logistic regression', 'Bias-variance tradeoff', 'Regularization (Ridge, Lasso)', 'Gradient descent'] },
    { unit: 2, title: 'Kernel Methods & Ensembles', topics: ['Support vector machines', 'Decision trees and pruning', 'Random forests and gradient boosting'] },
    { unit: 3, title: 'Unsupervised Learning', topics: ['K-Means and hierarchical clustering', 'PCA dimensionality reduction', 'Expectation-Maximization'] },
    { unit: 4, title: 'Neural Networks & Evaluation', topics: ['Backpropagation', 'CNNs and regularization', 'ROC/AUC, F1, cross-validation'] },
  ],
  'Digital Signal Processing': [
    { unit: 1, title: 'Discrete-Time Signals & Systems', topics: ['LTI properties', 'Linear and circular convolution', 'Z-transform and ROC analysis'] },
    { unit: 2, title: 'DFT & FFT Algorithms', topics: ['Discrete Fourier Transform properties', 'Radix-2 DIT and DIF FFT', 'Overlap-add and overlap-save'] },
    { unit: 3, title: 'IIR & FIR Filter Design', topics: ['Butterworth and Chebyshev filters', 'Bilinear transformation', 'Windowing techniques (Hamming, Kaiser)'] },
    { unit: 4, title: 'Multirate DSP', topics: ['Decimation and interpolation', 'Filter banks', 'Finite word-length effects'] },
  ],
};

function buildDefaultSyllabus(name: string, category: SubjectCategory): SyllabusUnit[] {
  const exact = SPECIFIC_SYLLABI[name];
  if (exact) return exact;
  if (category === 'Lab') {
    return [
      { unit: 1, title: 'Foundation & Setup Experiments', topics: ['Lab environment walkthrough', 'Core instrumentation / toolchain setup', 'Introductory guided exercises'] },
      { unit: 2, title: 'Core Implementation Experiments', topics: ['Standard problem implementations', 'Measurement, testing, and error analysis', 'Viva-voce checkpoints'] },
      { unit: 3, title: 'Applied Mini-Assignment & Evaluation', topics: ['Open-ended problem statement', 'Performance benchmarking and lab report submission'] },
    ];
  }
  if (category === 'Project' || category === 'Training') {
    return [
      { unit: 1, title: 'Proposal & Literature Review', topics: ['Problem formulation', 'Survey of existing methods and tools', 'Milestone schedule'] },
      { unit: 2, title: 'Design & Execution', topics: ['System architecture or experimental plan', 'Iterative implementation and testing', 'Supervisor review'] },
      { unit: 3, title: 'Documentation & Final Viva', topics: ['Technical report formatting', 'Demonstration and defense presentation'] },
    ];
  }
  return [
    { unit: 1, title: `Foundations of ${name}`, topics: ['Core terminology and scope', 'Fundamental principles and governing models', 'Introductory numerical examples'] },
    { unit: 2, title: 'Core Methods & Analysis', topics: ['Key theorems and analytical frameworks', 'Standard techniques and derivations', 'Comparative evaluation'] },
    { unit: 3, title: 'System Design & Problem Solving', topics: ['Applied design procedures', 'Optimization strategies', 'Case studies and exam patterns'] },
    { unit: 4, title: 'Advanced Topics & Applications', topics: ['Modern developments in the subject', 'Interdisciplinary applications', 'Semester review problem set'] },
  ];
}

function slugifyId(branch: BranchKey, sem: number, index: number): string {
  return `${branch.toLowerCase()}-s${sem}-${index + 1}`;
}

function generateSubjectCode(branch: BranchKey, sem: number, index: number, category: SubjectCategory): string {
  const prefix = branch === 'FIRSTYEAR' ? 'FYR' : branch;
  const suffix = category === 'Lab' ? 'P' : category === 'Project' ? 'R' : 'T';
  return `${prefix}-${sem}${String(index + 1).padStart(2, '0')}${suffix}`;
}

export const ALL_MANIT_SUBJECTS: Subject[] = (Object.keys(RAW_MANIT_CURRICULUM) as BranchKey[]).flatMap(
  (branch) => {
    const semesters = RAW_MANIT_CURRICULUM[branch];
    return Object.entries(semesters).flatMap(([semStr, list]) => {
      const semester = Number(semStr);
      return list.map((raw, idx) => {
        const name = raw.subname.trim();
        const category = inferCategory(name);
        const code = raw.code ?? generateSubjectCode(branch, semester, idx, category);
        const ltpPart = raw.ltp ? ` · L-T-P: ${raw.ltp}` : '';
        const notePart = raw.note ? ` · ${raw.note}` : '';
        return {
          id: slugifyId(branch, semester, idx),
          name,
          code,
          branch,
          semester,
          credit: raw.credit,
          ltp: raw.ltp,
          note: raw.note,
          category,
          description: `${branch === 'FIRSTYEAR' ? 'First Year B.Tech' : `B.Tech ${branch}`} · Semester ${semester} ${category.toLowerCase()} course (${raw.credit} ${raw.credit === 1 ? 'credit' : 'credits'}${ltpPart})${notePart}.`,
          syllabus: buildDefaultSyllabus(name, category),
        };
      });
    });
  }
);

export function getSubjectsForBranchAndSemester(branch: BranchKey, semester: number): Subject[] {
  const resolvedBranch: BranchKey = semester <= 2 ? 'FIRSTYEAR' : branch === 'FIRSTYEAR' ? 'CSE' : branch;
  return ALL_MANIT_SUBJECTS.filter((s) => s.branch === resolvedBranch && s.semester === semester);
}

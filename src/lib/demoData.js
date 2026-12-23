// Sample multi-school dataset used when running in Demo Mode (before Supabase .env is connected).
// Notice how every record is scoped by schoolId to mirror PostgreSQL RLS tenant isolation.

export const DEMO_SCHOOLS = [
  {
    id: 'school-dpa',
    code: 'DPA-DEL',
    name: 'Delhi Public Academy',
    city: 'New Delhi',
    plan: 'Premium',
    status: 'active',
    studentsCount: 1420,
    teachersCount: 78,
    attendanceRate: 94.2,
    feesCollectedPercent: 86,
    monthlyRevenue: 45000,
    expiresAt: '2027-03-31',
  },
  {
    id: 'school-sis',
    code: 'SIS-NOI',
    name: 'Sunrise International School',
    city: 'Noida',
    plan: 'Standard',
    status: 'active',
    studentsCount: 860,
    teachersCount: 49,
    attendanceRate: 91.6,
    feesCollectedPercent: 79,
    monthlyRevenue: 28000,
    expiresAt: '2027-01-15',
  },
  {
    id: 'school-gvs',
    code: 'GVS-GGN',
    name: 'Green Valley Senior Secondary',
    city: 'Gurugram',
    plan: 'Basic',
    status: 'pending',
    studentsCount: 410,
    teachersCount: 24,
    attendanceRate: 89.4,
    feesCollectedPercent: 72,
    monthlyRevenue: 15000,
    expiresAt: '2027-06-30',
  },
];

export const PLATFORM_GROWTH_DATA = [
  { month: 'Jul', schools: 6, students: 4200 },
  { month: 'Aug', schools: 8, students: 5800 },
  { month: 'Sep', schools: 10, students: 7100 },
  { month: 'Oct', schools: 12, students: 8900 },
  { month: 'Nov', schools: 14, students: 10400 },
  { month: 'Dec', schools: 16, students: 12150 },
];

export const SCHOOL_ATTENDANCE_TREND = {
  'school-dpa': [
    { day: 'Mon', present: 95, absent: 5 },
    { day: 'Tue', present: 94, absent: 6 },
    { day: 'Wed', present: 96, absent: 4 },
    { day: 'Thu', present: 93, absent: 7 },
    { day: 'Fri', present: 94, absent: 6 },
    { day: 'Sat', present: 92, absent: 8 },
  ],
  'school-sis': [
    { day: 'Mon', present: 91, absent: 9 },
    { day: 'Tue', present: 92, absent: 8 },
    { day: 'Wed', present: 90, absent: 10 },
    { day: 'Thu', present: 93, absent: 7 },
    { day: 'Fri', present: 92, absent: 8 },
    { day: 'Sat', present: 89, absent: 11 },
  ],
};

export const SCHOOL_NOTICES = {
  'school-dpa': [
    { id: 'n1', title: 'Winter Vacation Schedule', audience: 'All', date: '22 Dec 2026' },
    { id: 'n2', title: 'Pre-Board Exam Timetable Published', audience: 'Class 10 & 12', date: '20 Dec 2026' },
    { id: 'n3', title: 'PTM Scheduled for Saturday 9:00 AM', audience: 'Parents', date: '18 Dec 2026' },
  ],
  'school-sis': [
    { id: 'n4', title: 'Annual Sports Day Registrations Open', audience: 'All', date: '21 Dec 2026' },
    { id: 'n5', title: 'Q3 Fee Reminder — Last Date 30 Dec', audience: 'Parents', date: '19 Dec 2026' },
  ],
};

export const TEACHER_CLASSES = [
  { id: 'c1', className: 'Class 10 - A', subject: 'Mathematics', students: 42, attendanceDone: true, pendingMarks: 0 },
  { id: 'c2', className: 'Class 10 - B', subject: 'Mathematics', students: 39, attendanceDone: false, pendingMarks: 12 },
  { id: 'c3', className: 'Class 9 - A', subject: 'Physics', students: 44, attendanceDone: true, pendingMarks: 5 },
];

export const STUDENT_SUBJECT_MARKS = [
  { subject: 'Maths', marks: 92, max: 100 },
  { subject: 'Science', marks: 88, max: 100 },
  { subject: 'English', marks: 84, max: 100 },
  { subject: 'Hindi', marks: 90, max: 100 },
  { subject: 'SST', marks: 81, max: 100 },
  { subject: 'CS', marks: 96, max: 100 },
];

export const PARENT_CHILDREN = [
  {
    id: 'stu-1',
    studentCode: 'DPA-1042',
    name: 'Aarav Sharma',
    className: 'Class 10 - A',
    attendanceRate: 95.4,
    latestGrade: 'A+',
    averagePercent: 88.5,
    feeStatus: 'Paid',
    pendingFeeAmount: 0,
    recentMarks: [
      { subject: 'Mathematics', score: '92 / 100' },
      { subject: 'Science', score: '88 / 100' },
      { subject: 'Computer Science', score: '96 / 100' },
    ],
  },
  {
    id: 'stu-2',
    studentCode: 'DPA-2189',
    name: 'Ananya Sharma',
    className: 'Class 6 - B',
    attendanceRate: 92.8,
    latestGrade: 'A',
    averagePercent: 84.0,
    feeStatus: 'Pending',
    pendingFeeAmount: 8500,
    recentMarks: [
      { subject: 'Mathematics', score: '85 / 100' },
      { subject: 'English', score: '89 / 100' },
      { subject: 'Science', score: '82 / 100' },
    ],
  },
];

export const DEMO_USERS = {
  super_admin: {
    id: 'demo-super-admin',
    fullName: 'Karan (Platform Owner)',
    email: 'owner@rename-school-saas.in',
    role: 'super_admin',
    schoolId: null,
  },
  school_admin: {
    id: 'demo-school-admin',
    fullName: 'Dr. Meenakshi Rao',
    email: 'principal@dpa-delhi.edu.in',
    role: 'school_admin',
    schoolId: 'school-dpa',
  },
  teacher: {
    id: 'demo-teacher',
    fullName: 'Mrs. Priya Verma',
    email: 'priya.verma@dpa-delhi.edu.in',
    role: 'teacher',
    schoolId: 'school-dpa',
  },
  student: {
    id: 'demo-student',
    fullName: 'Aarav Sharma',
    email: 'aarav.1042@dpa-delhi.edu.in',
    role: 'student',
    schoolId: 'school-dpa',
  },
  parent: {
    id: 'demo-parent',
    fullName: 'Mr. Rohit Sharma',
    email: 'rohit.sharma@gmail.com',
    role: 'parent',
    schoolId: 'school-dpa',
  },
};

export const ROLE_HOME_ROUTE = {
  super_admin: '/super-admin',
  school_admin: '/school-admin',
  teacher: '/teacher',
  student: '/student',
  parent: '/parent',
};

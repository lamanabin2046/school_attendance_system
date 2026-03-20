require('dotenv').config({ path: __dirname + '/../.env' });
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const Municipality = require('../models/Municipality');
const Ward = require('../models/Ward');
const School = require('../models/School');
const Class = require('../models/Class');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');

const seed = async () => {
  await connectDB();
  console.log('Connected. Seeding...');

  // Clear existing data
  await Promise.all([
    Municipality.deleteMany(),
    Ward.deleteMany(),
    School.deleteMany(),
    Class.deleteMany(),
    User.deleteMany(),
    Teacher.deleteMany(),
    Student.deleteMany(),
  ]);
  console.log('Cleared existing data.');

  // ── Municipality ────────────────────────────────────────────────────────────
  const municipality = await Municipality.create({
    name: 'Pokhara Metropolitan City',
    code: 'PMC',
    district: 'Kaski',
    province: 'Gandaki',
    address: 'Pokhara, Kaski',
    contact: '061-123456',
    email: 'info@pokhara.gov.np',
  });

  // ── Municipality Admin ──────────────────────────────────────────────────────
  const muniAdmin = await User.create({
    name: 'Municipality Admin',
    email: 'admin@municipality.gov.np',
    phone: '9800000001',
    password: 'Admin@1234',
    role: 'municipality_admin',
    municipality: municipality._id,
  });
  console.log('Municipality admin:', muniAdmin.email);

  // ── Wards ───────────────────────────────────────────────────────────────────
  const ward1 = await Ward.create({
    municipality: municipality._id,
    wardNumber: 1,
    name: 'Ward 1 - Central',
    contact: '9800000010',
  });

  const ward2 = await Ward.create({
    municipality: municipality._id,
    wardNumber: 2,
    name: 'Ward 2 - East',
    contact: '9800000011',
  });

  // ── Ward Chairpersons ───────────────────────────────────────────────────────
  const ward1Chair = await User.create({
    name: 'Ram Bahadur Thapa',
    email: 'ward1chair@municipality.gov.np',
    phone: '9800000020',
    password: 'Ward@1234',
    role: 'ward_chairperson',
    municipality: municipality._id,
    ward: ward1._id,
  });
  await Ward.findByIdAndUpdate(ward1._id, { chairperson: ward1Chair._id });

  // ── Schools ─────────────────────────────────────────────────────────────────
  const school1 = await School.create({
    municipality: municipality._id,
    ward: ward1._id,
    name: 'Shree Bal Mandir Basic School',
    code: 'SCH-001',
    type: 'basic_upper',
    gradeFrom: 'ECD',
    gradeTo: '8',
    address: 'Ward 1, Pokhara',
    contact: '061-234567',
    email: 'balmandir@school.edu.np',
    principalName: 'Sita Devi Sharma',
  });

  const school2 = await School.create({
    municipality: municipality._id,
    ward: ward1._id,
    name: 'Shree Janata Secondary School',
    code: 'SCH-002',
    type: 'secondary',
    gradeFrom: 'ECD',
    gradeTo: '10',
    address: 'Ward 1, Pokhara',
    contact: '061-345678',
    email: 'janata@school.edu.np',
    principalName: 'Hari Prasad Adhikari',
  });

  // ── School Admin ────────────────────────────────────────────────────────────
  const school1Admin = await User.create({
    name: 'Sita Devi Sharma',
    email: 'admin@balmandir.edu.np',
    phone: '9800000030',
    password: 'School@1234',
    role: 'school_admin',
    municipality: municipality._id,
    school: school1._id,
  });

  // ── SMC Member ──────────────────────────────────────────────────────────────
  await User.create({
    name: 'Gopal Prasad Gurung',
    email: 'smc@balmandir.edu.np',
    phone: '9800000040',
    password: 'Smc@1234',
    role: 'smc_member',
    municipality: municipality._id,
    school: school1._id,
  });

  // ── Classes ─────────────────────────────────────────────────────────────────
  const YEAR = '2081';
  const class5A = await Class.create({
    school: school1._id, grade: '5', section: 'A', academicYear: YEAR,
  });
  const classECD = await Class.create({
    school: school1._id, grade: 'ECD', section: 'A', academicYear: YEAR,
  });
  const class3A = await Class.create({
    school: school1._id, grade: '3', section: 'A', academicYear: YEAR,
  });

  // ── Teacher User + Profile ──────────────────────────────────────────────────
  const teacherUser = await User.create({
    name: 'Mina Kumari Thapa',
    email: 'mina.thapa@balmandir.edu.np',
    phone: '9800000050',
    password: 'Teacher@1234',
    role: 'class_teacher',
    municipality: municipality._id,
    school: school1._id,
  });

  const teacher = await Teacher.create({
    user: teacherUser._id,
    school: school1._id,
    employeeId: 'EMP-001',
    name: 'Mina Kumari Thapa',
    gender: 'female',
    subject: 'Nepali',
    joinDate: new Date('2015-04-01'),
    assignedClasses: [class5A._id],
  });

  // Link class teacher to class
  await Class.findByIdAndUpdate(class5A._id, { classTeacher: teacher._id });

  // ── Students ────────────────────────────────────────────────────────────────
  const parentUser = await User.create({
    name: 'Bikash Sharma',
    email: 'bikash.sharma@gmail.com',
    phone: '9800000060',
    password: 'Parent@1234',
    role: 'parent',
    municipality: municipality._id,
    school: school1._id,
  });

  await Student.create({
    school: school1._id,
    class: class5A._id,
    rollNumber: '1',
    name: 'Aayush Sharma',
    gender: 'male',
    admissionNumber: 'ADM-2081-001',
    academicYear: YEAR,
    parents: [{ user: parentUser._id, relation: 'father', isPrimary: true }],
  });

  await Student.create({
    school: school1._id,
    class: class5A._id,
    rollNumber: '2',
    name: 'Priya Gurung',
    gender: 'female',
    admissionNumber: 'ADM-2081-002',
    academicYear: YEAR,
    parents: [],
  });

  await Student.create({
    school: school1._id,
    class: class5A._id,
    rollNumber: '3',
    name: 'Suraj Basnet',
    gender: 'male',
    admissionNumber: 'ADM-2081-003',
    academicYear: YEAR,
    parents: [],
  });

  console.log('\n✅ Seed complete! Login credentials:');
  console.log('──────────────────────────────────────────────');
  console.log('Municipality Admin : admin@municipality.gov.np / Admin@1234');
  console.log('School Admin       : admin@balmandir.edu.np   / School@1234');
  console.log('SMC Member         : smc@balmandir.edu.np     / Smc@1234');
  console.log('Ward Chairperson   : ward1chair@municipality.gov.np / Ward@1234');
  console.log('Class Teacher      : mina.thapa@balmandir.edu.np / Teacher@1234');
  console.log('Parent             : bikash.sharma@gmail.com  / Parent@1234');
  console.log('──────────────────────────────────────────────\n');

  mongoose.connection.close();
};

seed().catch((err) => {
  console.error(err);
  mongoose.connection.close();
});

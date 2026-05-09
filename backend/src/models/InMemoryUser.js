const bcrypt = require('bcryptjs');

/**
 * In-memory User store — used when MongoDB is not available.
 * Mimics the Mongoose User model interface so controllers work unchanged.
 */

const users = new Map();
let idCounter = 1;
let seedPromise = null;

// Seed demo users
const seedDemoUsers = async () => {
  if (users.size > 0) return; // Already seeded

  const demos = [
    { name: 'Admin User', email: 'admin@graamshiksha.in', password: 'admin123', role: 'admin' },
    { name: 'Priya Sharma', email: 'teacher@graamshiksha.in', password: 'teacher123', role: 'teacher', college: 'Govt Degree College', department: 'Computer Science' },
    { name: 'Rahul Kumar', email: 'student@graamshiksha.in', password: 'student123', role: 'student', college: 'Govt Degree College', department: 'Computer Science' },
    { name: 'Meena Devi', email: 'parent@graamshiksha.in', password: 'parent123', role: 'parent' },
  ];

  for (const d of demos) {
    const salt = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(d.password, salt);
    const id = String(idCounter++);
    users.set(id, {
      _id: id,
      name: d.name,
      email: d.email,
      password: hashed,
      role: d.role,
      phone: '',
      avatar: '',
      college: d.college || '',
      department: d.department || '',
      isVerified: true,
      isApproved: true,
      language: 'en',
      children: [],
      enrolledCourses: [],
      lastActive: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  console.log(`📋 Seeded ${demos.length} demo users`);
};

// Start seeding immediately, store the promise so we can await it
seedPromise = seedDemoUsers();

// Ensure seed is complete before any operation
async function ensureSeeded() {
  if (seedPromise) await seedPromise;
}

// Mongoose-like document wrapper
function wrapDoc(userData) {
  if (!userData) return null;
  const doc = { ...userData, id: userData._id };

  doc.comparePassword = async function (candidate) {
    return bcrypt.compare(candidate, userData.password);
  };

  doc.save = async function () {
    users.set(userData._id, {
      ...userData,
      lastActive: doc.lastActive || userData.lastActive,
      updatedAt: new Date(),
    });
    return doc;
  };

  doc.populate = function () { return doc; };

  return doc;
}

// Helper to clone a user object (strip password by default)
function sanitize(user) {
  if (!user) return null;
  const copy = { ...user };
  delete copy.password;
  copy.id = copy._id;
  return copy;
}

const InMemoryUser = {
  async create(data) {
    await ensureSeeded();

    // Check unique email
    for (const u of users.values()) {
      if (u.email === data.email.toLowerCase()) {
        const err = new Error('User already exists with this email');
        err.code = 11000;
        throw err;
      }
    }

    const salt = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(data.password, salt);
    const id = String(idCounter++);

    const user = {
      _id: id,
      name: data.name,
      email: data.email.toLowerCase(),
      password: hashed,
      role: data.role || 'student',
      phone: data.phone || '',
      avatar: data.avatar || '',
      college: data.college || '',
      department: data.department || '',
      isVerified: false,
      isApproved: data.isApproved !== undefined ? data.isApproved : true,
      language: data.language || 'en',
      children: [],
      enrolledCourses: [],
      lastActive: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    users.set(id, user);
    return wrapDoc(user);
  },

  findOne(query) {
    let selectPassword = false;

    const resultPromise = ensureSeeded().then(() => {
      let found = null;
      for (const u of users.values()) {
        if (query.email && u.email === query.email.toLowerCase()) {
          found = u;
          break;
        }
      }
      if (!found) return null;
      const doc = wrapDoc(found);
      if (!selectPassword) delete doc.password;
      return doc;
    });

    // Return a thenable with .select() chain support
    const chain = {
      select(fields) {
        if (fields === '+password') selectPassword = true;
        return chain;
      },
      then(resolve, reject) {
        return resultPromise.then(resolve, reject);
      },
      catch(fn) {
        return resultPromise.catch(fn);
      },
    };

    return chain;
  },

  findById(id) {
    const resultPromise = ensureSeeded().then(() => {
      const user = users.get(String(id));
      if (!user) return null;
      const doc = wrapDoc(user);
      delete doc.password;
      return doc;
    });

    const chain = {
      populate() { return chain; },
      then(resolve, reject) {
        return resultPromise.then(resolve, reject);
      },
      catch(fn) {
        return resultPromise.catch(fn);
      },
    };

    return chain;
  },

  async findByIdAndUpdate(id, data, opts) {
    await ensureSeeded();
    const user = users.get(String(id));
    if (!user) return null;

    const allowed = ['name', 'phone', 'language', 'avatar', 'college', 'department'];
    for (const key of allowed) {
      if (data[key] !== undefined) user[key] = data[key];
    }
    user.updatedAt = new Date();
    users.set(String(id), user);

    return sanitize(user);
  },

  async find(query) {
    await ensureSeeded();
    let results = [...users.values()];
    if (query?.role) results = results.filter(u => u.role === query.role);
    return results.map(u => sanitize(u));
  },

  async countDocuments(query) {
    await ensureSeeded();
    if (!query) return users.size;
    let count = 0;
    for (const u of users.values()) {
      if (query.role && u.role !== query.role) continue;
      count++;
    }
    return count;
  },
};

module.exports = InMemoryUser;

import { env } from '../config/env.js'
import { User } from '../models/index.js'
import { hashPassword, PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../utils/password.js'

const DEMO_USERS = [
  { name: 'Aarav Sharma', email: 'aarav@taskflow.local' },
  { name: 'Priya Patel', email: 'priya@taskflow.local' },
  { name: 'Rohan Mehta', email: 'rohan@taskflow.local' },
  { name: 'Sneha Iyer', email: 'sneha@taskflow.local' },
  { name: 'Vikram Singh', email: 'vikram@taskflow.local' },
  { name: 'Ananya Rao', email: 'ananya@taskflow.local' },
  { name: 'Karthik Nair', email: 'karthik@taskflow.local' },
  { name: 'Divya Menon', email: 'divya@taskflow.local' },
  { name: 'Arjun Reddy', email: 'arjun@taskflow.local' },
  { name: 'Meera Joshi', email: 'meera@taskflow.local' }
]

export async function seedUsers() {
  const password = env.seedAdmin.password

  if (!PASSWORD_POLICY.test(password)) {
    throw new Error('SEED_ADMIN_PASSWORD is invalid. ' + PASSWORD_POLICY_MESSAGE)
  }

  const passwordHash = await hashPassword(password)

  let created = 0
  let skipped = 0

  for (const person of DEMO_USERS) {
    const existing = await User.findOne({ where: { email: person.email } })

    if (existing) {
      skipped = skipped + 1
      continue
    }

    await User.create({
      name: person.name,
      email: person.email,
      passwordHash: passwordHash,
      role: 'member',
      isVerified: true
    })

    created = created + 1
  }

  console.info('[seed] demo users created: ' + created + ', already present: ' + skipped)

  if (created > 0) {
    console.info('       password for all of them : ' + password)
    console.info('       (login still requires the two-step email OTP)')
  }
}

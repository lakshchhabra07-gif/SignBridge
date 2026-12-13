import assert from 'node:assert/strict'
import {
  getPasswordErrors,
  isValidEmail,
  isValidFullName,
  normalizeEmail,
  normalizeIndianPhone,
  validateSignupPayload,
} from '../shared/authValidation.js'

const validPayload = {
  fullName: '  Ananya Sharma  ',
  email: '  ANANYA@example.com  ',
  phone: '98765 43210',
  password: 'StrongPass123!',
  confirmPassword: 'StrongPass123!',
}

assert.equal(isValidEmail('person@example.com'), true)
assert.equal(isValidEmail('not-an-email'), false)
assert.equal(isValidFullName('Ananya Sharma'), true)
assert.equal(isValidFullName('A1'), false)
assert.equal(normalizeEmail('  Person@Example.com  '), 'person@example.com')

assert.equal(normalizeIndianPhone('98765 43210'), '+919876543210')
assert.equal(normalizeIndianPhone('+91 (98765) 43210'), '+919876543210')
assert.equal(normalizeIndianPhone('91-98765-43210'), '+919876543210')
assert.equal(normalizeIndianPhone('58765 43210'), null)
assert.equal(normalizeIndianPhone('+1 202 555 0123'), null)
assert.equal(normalizeIndianPhone('98765 ABC10'), null)

assert.deepEqual(getPasswordErrors('lowercase123'), [
  'Add at least one uppercase letter.',
  'Add at least one special character.',
])
assert.deepEqual(getPasswordErrors('NOLOWERCASE123'), [
  'Add at least one lowercase letter.',
  'Add at least one special character.',
])
assert.deepEqual(getPasswordErrors('NoDigitsHere'), [
  'Add at least one number.',
  'Add at least one special character.',
])

const validResult = validateSignupPayload(validPayload)
assert.deepEqual(validResult.fieldErrors, {})
assert.deepEqual(validResult.normalized, {
  fullName: 'Ananya Sharma',
  email: 'ananya@example.com',
  phone: '+919876543210',
})

const invalidEmail = validateSignupPayload({ ...validPayload, email: 'bad-address' })
assert.ok(invalidEmail.fieldErrors.email)

const invalidName = validateSignupPayload({ ...validPayload, fullName: 'Ananya 123' })
assert.ok(invalidName.fieldErrors.fullName)

const invalidPhone = validateSignupPayload({ ...validPayload, phone: '12345' })
assert.ok(invalidPhone.fieldErrors.phone)

const weakPassword = validateSignupPayload({
  ...validPayload,
  password: 'lowercase123',
  confirmPassword: 'lowercase123',
})
assert.deepEqual(weakPassword.fieldErrors.password, [
  'Add at least one uppercase letter.',
  'Add at least one special character.',
])

const mismatchedPassword = validateSignupPayload({
  ...validPayload,
  confirmPassword: 'DifferentPass123',
})
assert.deepEqual(mismatchedPassword.fieldErrors.confirmPassword, ['Passwords do not match.'])

console.log('Auth validation checks passed: name, email, Indian phone, password rules, and confirmation')

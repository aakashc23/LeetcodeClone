import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';

passport.serializeUser((user, done) => {
  done(null, user.id);
});
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user || false);
  } catch (err) {
    done(err);
  }
});

// Build a valid, unique username (model requires 3-20 chars and uniqueness).
async function makeUniqueUsername(seed) {
  let base = String(seed || 'user').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 14);
  if (base.length < 3) base = (base + 'user').slice(0, 8);
  let candidate = base;
  for (let i = 0; i < 20; i++) {
    if (!(await User.exists({ username: candidate }))) return candidate;
    candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${base.slice(0, 8)}${Date.now().toString(36)}`.slice(0, 20);
}

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: '/api/auth/google/callback',
  proxy: true
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value?.toLowerCase();
    const photo = profile.photos?.[0]?.value;

    let user = await User.findOne({ googleId: profile.id });

    // Same email already registered the normal way -> link the Google account instead of failing on the unique index
    if (!user && email) {
      user = await User.findOne({ email });
      if (user) {
        user.googleId = profile.id;
        await user.save({ validateModifiedOnly: true });
      }
    }

    if (!user) {
      if (!email) return done(new Error('Google account has no email address'));
      const username = await makeUniqueUsername(email.split('@')[0] || profile.displayName);
      user = await User.create({
        googleId: profile.id,
        username,
        email,
        password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), // random, unused (>= 6 chars)
        isVerified: true,
        profile: {
          firstName: profile.name?.givenName || '',
          lastName: profile.name?.familyName || '',
          avatar: photo || `default:${username.charAt(0).toUpperCase()}`,
          linkedIn: '',
          github: '',
          bio: '',
          location: '',
          college: '',
          branch: '',
          graduationYear: null
        }
      });
    } else if (!user.profile || !user.profile.avatar || user.profile.avatar.trim() === '') {
      user.profile = {
        ...(user.profile?.toObject?.() || user.profile || {}),
        avatar: photo || `default:${user.username.charAt(0).toUpperCase()}`
      };
      await user.save({ validateModifiedOnly: true });
    }
    return done(null, user);
  } catch (err) {
    console.error('❌ Google strategy error:', err);
    return done(err, null);
  }
}));

require('dotenv').config();
var mongoose = require('mongoose');
var User = require('./models/user');
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var passport = require('passport');
var session = require('express-session');
var MongoStore = require('connect-mongo').MongoStore;
var GitHubStrategy = require('passport-github2').Strategy;
var GoogleStrategy = require('passport-google-oauth20').Strategy;

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var assignmentsRouter = require('./routes/assignments');
var authRouter = require('./routes/auth');

var app = express();

// GitHub authentication strategy
passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL: process.env.GITHUB_CALLBACK_URL,
  state: true
}, async function(accessToken, refreshToken, profile, done) {
  try {
    var user = await User.findOneAndUpdate(
      {
        provider: 'github',
        providerId: profile.id
      },
      {
        $set: {
          displayName: profile.displayName || profile.username
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true
      }
    );

    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

// Google authentication strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL,
  state: true
}, async function(accessToken, refreshToken, profile, done) {
  try {
    var user = await User.findOneAndUpdate(
      {
        provider: 'google',
        providerId: profile.id
      },
      {
        $set: {
          displayName: profile.displayName
        }
      },
      {
        upsert: true,
        new: true,
        runValidators: true
      }
    );

    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

// Serialize user
passport.serializeUser(function(user, done) {
  done(null, user.id);
});

// Deserialize user
passport.deserializeUser(async function(id, done) {
  try {
    var user = await User.findById(id);
    done(null, user || false);
  } catch (err) {
    done(err);
  }
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
  })
  .catch(() => {
    console.error('MongoDB connection failed');
  });

// View engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.set('trust proxy', 1);

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI
  }),
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Make authenticated user available to views
app.use(function(req, res, next) {
  res.locals.user = req.user || null;
  next();
});

// Application routes
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/assignments', assignmentsRouter);
app.use('/auth', authRouter);

// Catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// Error handler
app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
var express = require('express');
var router = express.Router();
var passport = require('passport');

// GitHub login
router.get('/github',
  passport.authenticate('github')
);

// GitHub callback
router.get('/github/callback',
  passport.authenticate('github', {
    failureRedirect: '/'
  }),
  function(req, res) {
    res.redirect('/assignments');
  }
);

// Google login
router.get('/google',
  passport.authenticate('google', {
    scope: ['profile', 'email']
  })
);

// Google callback
router.get('/google/callback',
  passport.authenticate('google', {
    failureRedirect: '/'
  }),
  function(req, res) {
    res.redirect('/assignments');
  }
);

// Logout
router.post('/logout', function(req, res, next) {
  req.logout(function(err) {
    if (err) {
      return next(err);
    }
    res.redirect('/');
  });
});

module.exports = router;
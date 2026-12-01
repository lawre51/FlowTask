/* Vérifie le token envoyé par le client par cloudflare pour vérifier que ce n'est pas un robot*/

const verifyTurnstile = async (req, res, next) => {
  const token = req.body?.turnstileToken;

  if (!token) {
    return res.status(400).json({ message: 'errors.captcha.required' });
  }

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.TURNSTILE_SECRET,
        response: token,
        remoteip: req.ip
      })
    });

    const result = await response.json();

    if (!result.success) {
      return res.status(400).json({ message: 'errors.captcha.failed' });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: 'errors.server.internal' });
  }
};

module.exports = { verifyTurnstile };
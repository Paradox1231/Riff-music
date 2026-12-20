# Riff

Private MP3 converter for music you own or are authorized to download. Import one public YouTube Music or YouTube track at a time, or upload the original audio or video. YouTube may block imports from shared hosting networks. DRM-protected, private, and sign-in-only tracks are unsupported.

## Free Render deployment

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Paradox1231/Riff-music)

Use a free Hobby workspace without a payment method. Render suspends free services or pauses builds at the monthly limits when there's no payment method. Stop if asked to add a card or choose a paid plan. Check [Render's free service limits](https://render.com/docs/free).

Connect this repository as a Render Blueprint. Confirm the preview shows one Free web service, no other resources and no charges. The service uses a generated RIFF_PASSWORD secret. After deployment, open the service's Environment section to view the generated password. Sign in at the service HTTPS URL with username **riff** and that password. Keep the password private. Only /health is available without authentication.

Free instances sleep after inactivity. The first visit can take about a minute. The service processes media in temporary storage and keeps up to 30 conversion details in the user's browser. The Free service processes one track at a time. Keep uploads under 50 MiB and imported tracks under one hour. High outbound traffic may trigger suspension.

Test with a short licensed track before relying on URL imports. A successful /health check verifies the web server only.

## Testing

With Python 3.12, Node.js 24 and FFmpeg installed, install requirements.txt into a virtual environment and run python test_hosted.py. The smoke test uses synthetic audio and does not contact YouTube.

Inter is distributed under the SIL Open Font License in public/inter-license.txt.

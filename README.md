# Riff

[Open the free GitHub Pages version](https://paradox1231.github.io/Riff-music/)

### Browser version

No backend or new account is required. Use only music you own or are authorized to record. Links open the selected track on YouTube. They do not grant access to the underlying audio file.

1. In desktop Chrome or Edge, paste a single HTTPS link. Choose a bitrate and press **Open track**.
2. Pause and rewind the track. Return to Riff, press **Share music tab**, select the YouTube tab and enable **Share tab audio**. The browser asks for video and audio sharing together. Riff only records audio and never requests a microphone.
3. Play the track. Stop sharing at the end or return to Riff and press **Finish recording**. Listen to the preview, then download the MP3. Audio from the whole tab is included, so watch for ads and autoplay. Protected playback may be silent.

On iPhone, iPad or browsers without tab audio sharing, choose **Local file** and select a compatible recording or an original file. Limit 50 MB and 12 minutes. History is stored in this browser and can be cleared. Riff does not upload the audio.

The GitHub Pages entry point is index.html. It shares art, fonts and styling with the optional server version. The browser worker uses [LAME](https://lame.sourceforge.net/) via [lamejs 1.2.1](https://github.com/zhuker/lamejs). Unmodified JavaScript source and the license are in pages/lame.all.js and pages/COPYING.txt.

## Optional server version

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

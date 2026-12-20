import io
import os
import secrets
import sys
import unittest
import wave
from unittest.mock import patch

token = secrets.token_urlsafe(32)
with patch.dict(os.environ, RIFF_PASSWORD=token), patch.object(sys, 'argv', ['server.py', '--hosted']):
    import server

class Hosting(unittest.TestCase):
    def test_private(self):
        client = server.app.test_client()
        self.assertEqual(client.get('/health').status_code, 200)
        self.assertEqual(client.get('/').status_code, 401)
        self.assertEqual(client.get('/app.js').status_code, 401)
        self.assertEqual(client.post('/convert',auth=('riff','wrong')).status_code, 401)
        auth = ('riff',token)
        with client.get('/',auth=auth) as home:
            self.assertEqual(home.status_code, 200)
        def supply_audio(track, directory, source):
            self.assertEqual(track, 'BaW_jenozKc')
            with wave.open(str(source),'wb') as wav:
                wav.setparams((1,2,44100,0,'NONE',''))
                wav.writeframes(bytes(88200))
            return "Test"
        with patch.object(server, 'import_track', supply_audio):
            with client.post('/convert',auth=auth,data=dict(bitrate='192',url='https://music.youtube.com/watch?v=BaW_jenozKc')) as audio:
                self.assertEqual(audio.status_code,200)
                self.assertEqual(audio.mimetype,'audio/mpeg')
                self.assertGreater(len(audio.data),20000)

if __name__ == '__main__':
    unittest.main()

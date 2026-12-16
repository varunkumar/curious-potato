# Local melody analysis for Song Bloom

Use this experiment to compare two estimates of the main tune.
The script reads one local recording. It does not send the song to a service.
The JSON file contains note times, MIDI pitches and the SHA-256 hash of the recording.
The site does not include the Python packages or the model.

## Set up the tools

Use Python 3.11, uv and FFmpeg. Run these commands from the project folder.
Use an environment outside the project. The second install only supplies the model.

```sh
uv venv --python 3.11 ~/.venvs/song-bloom
uv pip install --python ~/.venvs/song-bloom/bin/python numpy==1.26.4 essentia==2.1b6.dev1389 onnxruntime==1.32.0
uv pip install --python ~/.venvs/song-bloom/bin/python --no-deps basic-pitch==0.4.0
```

## Process a recording

Replace the input path with a local file. Use a new output path for each run.

```sh
~/.venvs/song-bloom/bin/python scripts/song-bloom-local.py ~/Music/song.mp3 ~/Downloads/song.bloom.json
```

1. Open Song Bloom. Choose the same recording.
2. Select **Import notes** and choose the JSON file. This clears pitch edits.
3. Open **Compare notes**. Listen to each version at the same start time.
4. Use **Note analysis** to select a version for practice or download.

MELODIA tracks the main pitch. Basic Pitch + MELODIA uses a neural model to
find possible notes. It gives more weight to the main pitch and nearby notes.
Both methods can miss a slide, join repeated notes or follow the accompaniment.
They do not separate instruments. Backing uses the existing pitch filter.

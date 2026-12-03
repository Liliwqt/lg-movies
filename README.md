# Movies for LG webOS

Movies is a personal-use catalog for LG TVs. It was built for the Chromium 53 app engine and tested on the LG 43LM5750PTC.

Use the arrow keys and OK to browse. Movies opens on **Newest** and puts the titles with the most IMDb votes first within each release year. Switch to Popular or Top rated for a different order. The search box accepts movie names, IMDb IDs, and IMDb title links. The catalog and search run on the TV, and posters load from MetaHub.

**Play fullscreen** opens the title in VidSrc using Chromium Browser for webOS. Use the controls on the VidSrc page to start playback. Choose **Open in LG browser** to use the built-in browser. Movies also tries that browser if Chromium fails to launch. **View on IMDb** opens the title's IMDb page. [Chromium Browser for webOS](https://github.com/sarahahzub/WebOS-Chromium)

Selecting a title with a supported trailer opens the player and starts loading the clip inside Movies. Press Back to return to the movie details. Use **Play trailer** to watch it again. Trailers come from critic.de.

## Build and install

Install Python 3 and the LG webOS CLI. Run these commands from the repository root to download the datasets, generate `app/catalog.js` locally, and build the IPK in `dist/`. [IMDb datasets](https://data.imdb.com/non-commercial-datasets/)

```sh
python3 refresh-catalog.py --download
python3 package-app.py
```

Register the TV with LG Developer Mode. Replace `myTV` with the device name you configured in the CLI. [LG CLI guide](https://webostv.developer.lge.com/develop/tools/cli-dev-guide)

```sh
ares-install -d myTV dist/com.local.lgmovies_1.5.4_all.ipk
ares-launch -d myTV com.local.lgmovies
```

## Preview build

Run `python3 package-app.py --in-app-preview` to build Movies Preview. It installs alongside Movies under `com.local.lgmovies.preview`. Select **Play in Movies** to open the VidSrc title page inside the preview. [VidSrc embed documentation](https://vidsrc.sh/vidsrc/docs/)

### Chromium preview

Movies Chromium Preview opens the catalog fullscreen in the separately installed Chromium Browser. It serves the bundled catalog from the TV's loopback address. The Nun II, Oppenheimer, and The Batman use IMDb's embedded trailer player. Use the controls in the IMDb player to play or pause, and **Close trailer** to return to the movie details. [Chromium Browser for webOS](https://github.com/sarahahzub/WebOS-Chromium)

```sh
python3 package-app.py --chromium-preview
ares-install -d myTV dist/com.local.lgmovies.chromium_1.5.4_all.ipk
ares-launch -d myTV com.local.lgmovies.chromium
```

## Credits

Information courtesy of IMDb (https://www.imdb.com). Used with permission.

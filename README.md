# Movies for LG webOS

Movies is a personal-use catalog for LG TVs. It was built for the Chromium 53 app engine and tested on the LG 43LM5750PTC.

Use the arrow keys and OK to browse. Movies opens on **Newest** and puts the titles with the most IMDb votes first within each release year. Switch to Popular or Top rated for a different order. The search box accepts movie names, IMDb IDs, and IMDb title links. The catalog and search run on the TV, and posters load from MetaHub.

**Play fullscreen** opens the title in VidSrc using Chromium Browser for webOS. Use the controls on the VidSrc page to start playback. Choose **Open in LG browser** to use the built-in browser. Movies also tries that browser if Chromium fails to launch. **View on IMDb** opens the title's IMDb page. [Chromium Browser for webOS](https://github.com/sarahahzub/WebOS-Chromium)

## Build and install

Install Python 3 and the LG webOS CLI. Run these commands from the repository root to download the datasets, generate `app/catalog.js` locally, and build the IPK in `dist/`. [IMDb datasets](https://data.imdb.com/non-commercial-datasets/)

```sh
python3 refresh-catalog.py --download
python3 package-app.py
```

Register the TV with LG Developer Mode. Replace `myTV` with the device name you configured in the CLI. [LG CLI guide](https://webostv.developer.lge.com/develop/tools/cli-dev-guide)

```sh
ares-install -d myTV dist/com.local.lgmovies_1.5.1_all.ipk
ares-launch -d myTV com.local.lgmovies
```

## Preview build

Run `python3 package-app.py --in-app-preview` to build Movies Preview. It installs alongside Movies under `com.local.lgmovies.preview`. Select **Play in Movies** to open the VidSrc title page inside the preview. [VidSrc embed documentation](https://vidsrc.sh/vidsrc/docs/)

## Credits

Information courtesy of IMDb (https://www.imdb.com). Used with permission.

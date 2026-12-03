#!/usr/bin/env python3
"""Build the personal-use TV catalog from IMDb's public TSV exports."""
import argparse
import csv
import gzip
import heapq
import json
import shutil
import urllib.request
from datetime import date
from pathlib import Path

DATASETS = ('title.basics.tsv.gz', 'title.ratings.tsv.gz')
POPULAR_COUNT = 6000
RECENT_COUNT = 1000
DIRECT_IDS = {'tt10160976'}
OUTPUT = Path(__file__).resolve().parent / 'app' / 'catalog.js'


def dataset_rows(directory, filename):
    with gzip.open(directory / filename, 'rt', newline='', encoding='utf-8') as stream:
        yield from csv.DictReader(stream, delimiter='\t', quoting=csv.QUOTE_NONE)


def download_datasets(directory):
    directory.mkdir(parents=True, exist_ok=True)
    for filename in DATASETS:
        print('Downloading ' + filename, flush=True)
        target = directory / filename
        pending = target.with_suffix('.part')
        with urllib.request.urlopen('https://datasets.imdbws.com/' + filename, timeout=90) as response:
            with pending.open('wb') as stream:
                shutil.copyfileobj(response, stream)
        pending.replace(target)


def number(value):
    return int(value) if value.isdigit() else None


def catalog(directory):
    ratings = {
        row['tconst']: (float(row['averageRating']), int(row['numVotes']))
        for row in dataset_rows(directory, DATASETS[1])
        if int(row['numVotes']) >= 200 or row['tconst'] in DIRECT_IDS
    }
    eligible = []
    direct = []
    for row in dataset_rows(directory, DATASETS[0]):
        movie_id = row['tconst']
        if row['titleType'] != 'movie' or row['isAdult'] != '0':
            continue
        if movie_id not in ratings and movie_id not in DIRECT_IDS:
            continue
        title = row['primaryTitle']
        if title == '\\N':
            continue
        rating, votes = ratings.get(movie_id, (None, 0))
        movie = [
            movie_id, title, number(row['startYear']), number(row['runtimeMinutes']),
            '' if row['genres'] == '\\N' else row['genres'], rating, votes,
            row['originalTitle'] if row['originalTitle'] not in ('\\N', title) else '',
        ]
        eligible.append(movie)
        if movie_id in DIRECT_IDS:
            direct.append(movie)

    year = date.today().year
    popular = heapq.nlargest(POPULAR_COUNT, eligible, key=lambda movie: movie[6])
    recent = heapq.nlargest(RECENT_COUNT, (
        movie for movie in eligible if movie[2] is not None and year - 4 <= movie[2] <= year
    ), key=lambda movie: movie[6])
    merged = {movie[0]: movie for movie in popular + recent + direct}
    return sorted(merged.values(), key=lambda movie: (-movie[6], movie[0]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data-dir', default=Path('/tmp/lg-movies-imdb'), type=Path)
    parser.add_argument('--download', action='store_true', help='Get fresh IMDb exports before building.')
    args = parser.parse_args()
    if args.download:
        download_datasets(args.data_dir)
    movies = catalog(args.data_dir)
    if not movies:
        raise SystemExit('No movies found in the IMDb exports.')
    pending = OUTPUT.with_suffix('.tmp')
    with pending.open('w', encoding='utf-8') as stream:
        stream.write('window.IMDB_MOVIES = ')
        json.dump(movies, stream, ensure_ascii=True, separators=(',', ':'))
        stream.write(';\n')
    pending.replace(OUTPUT)
    print(f'Wrote {len(movies):,} movies to {OUTPUT.name} ({OUTPUT.stat().st_size:,} bytes).')


if __name__ == '__main__':
    main()

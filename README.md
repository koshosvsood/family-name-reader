# Family Name Reader

Reads family-history name cards, says each name aloud in its own language, and helps you find where the name comes from. It runs on Windows, needs no installation, and is free for personal, non-commercial use.

## Download

1. Open the [latest stable version](https://github.com/koshosvsood/family-name-reader/releases/latest).
2. Under **Assets**, download the file ending in **-Windows.zip**. It is a large file because all the voices are included.
3. Unzip the whole folder, then open **Family Name Reader.exe**.

Windows may say "Windows protected your PC" because the program isn't signed. Click **More info**, then **Run anyway**.

**Beta versions** are newer and less tested. They are marked *Pre-release* on the [releases page](https://github.com/koshosvsood/family-name-reader/releases). You can also switch between Stable and Beta in the program, under **Settings > Updates**.

## What it does

- Reads cards from photos, scans, PDFs, Word files and Google Docs, several at a time.
- Picks a language for each name from its spelling, birthplace, parents and history. You can change it.
- Shows phonetics and a plain "sounds like" spelling, and says the name aloud.
- Shows name origins on a map you can zoom and click, with sources, and opens record searches filled in for you.
- Reprints cards with phonetics, three to a page, and can group children of the same parents together.
- Keeps a searchable text log of your cards on your own PC, and warns you about possible duplicates.

**Languages:** English (American and British), French, German, Dutch, Spanish, Italian, Portuguese, Polish, Czech, Hungarian, Welsh, Swedish, Norwegian, Danish, Icelandic, Finnish and Russian.

Pronunciations marked "estimate" were worked out from the spelling. Families sometimes say a name their own way.

## Report a problem or an idea

- In the program, click **Report a problem**.
- Or [open a report here](https://github.com/koshosvsood/family-name-reader/issues/new/choose) with a free GitHub account.
- Or email **familynamereader@gmail.com**.

Reports on GitHub can be read by anyone. Please leave out ID numbers, reservation numbers and details about living people.

## Privacy

Cards are read on your PC. Your card log and saved cards stay in the program's own folder. Looking up a name's history sends that name to Wikimedia sites, and the update check contacts GitHub. "Start here.txt" has the details.

## Building it

```
npm ci --ignore-scripts
node tools/build.mjs
```

The voices and Electron are downloaded and checked against the checksums in `tools/parts.json`. To publish, set the version in `package.json`, add `notes/v<version>.md`, then open **Actions > Release > Run workflow**. A version containing `-beta` is published as a beta.

## Credits

See [Licenses and credits.txt](Licenses%20and%20credits.txt).

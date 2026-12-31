---
name: new-builder
description: "Starting a Qotoba Builder for a product: a design workspace in its repo, with a private artifact to work in. Not for: Opening a Builder that is there already, or changing one."
argument-hint: "[the product's name]"
disable-model-invocation: true
---

<!-- Made from the page "new-builder" in the Builder. Change it there. -->

Starting a Qotoba Builder for a product: a design workspace in its repo, with a private artifact to work in.

What was typed after the command: $ARGUMENTS

## Always

- Only add. Never change, move, delete or commit a file that was there.
- Don't push. The person does that in the Builder.
- The artifact stays private, and its address never goes in the repo.
- Say only what you saw happen. If a step failed, say which one and why.
- Use plain words with the person. They don't have to know these steps.

## Steps

Do them in this order.

### 1. Check the computer

```bash
node --version && git --version
```

Node must be 18 or newer. This session also needs tools that create an artifact from files, declare what it may use, and write to its database. Some may have to be loaded first, so search for them before you say they are not there.

**If something is missing:** say what, and where to get it, and stop. Nothing has been made yet. Don't install it yourself.

### 2. Know the product and its folder

Two things are needed: what the product is called, and the folder that is or will be its repo. Take them from what was typed, from the chat and from the folder this session is in. Look before you ask.

- In a repo, use that repo, from its top.
- If the chat names a repo on GitHub that is not on this computer, clone it.
- Otherwise a new or existing folder becomes the repo.
- A new folder or a clone goes beside the person's other repos. If you can't see where those are, suggest a folder in their home folder.

If the name or the folder is not clear, ask once, for both together, with one line on what the product is. Suggest an answer where you have something to go on, and just ask where you don't.

Never use a temporary or scratch folder, because it would be lost. A session that was started without a project is in one. When the folder is there, move this session to it, if the app has a tool for that. The move may only count from the next message, so use the full path of the repo in every command.

### 3. Put the Builder in the repo

The Builder comes from the public Qotoba repo. Get a copy of it first, in TEMP, which is this session's own temporary folder, outside REPO. If the copy is there already, from an earlier try, use it.

```bash
git clone -q --depth 1 https://github.com/eonyeje/qotoba "TEMP/qotoba"
```

Then put the Builder in:

```bash
node "TEMP/qotoba/CoreBuilder/session/builder.mjs" new --repo "REPO" --name "NAME" --about "ONE LINE"
```

REPO is the folder from step 2 and NAME is the product. ONE LINE says what the product is. Leave --about out if you don't know.

This makes the folder a repo if it isn't one, copies `CoreBuilder` to the top, puts the Builder in `Builders`, and commits only those. Keep the `id` and the `project` it prints. If it prints `others`, the repo already had Builders, and the new one stands beside them.

`main` is the branch that Push sends work to. If the person said another one for a new Builder, add `--main` with its name.

**If it fails:** it says why. Put that right and run it again. It goes on from where it stopped, and nothing is made twice.

### 4. Make the artifact

This may have been started before. Look for artifacts of this person's own with the product's name as title. In each one, read `app/builder` in its database, or, if that isn't there or can't be read, look for `Builder id` at the start of its page. If the id is the one from step 3, use that artifact. A title alone proves nothing. Run the command below in either case.

```bash
node "REPO/CoreBuilder/session/builder.mjs" artifact --home "PROJECT" --out "TEMP/artifact"
```

PROJECT is the project from step 3. TEMP is the same folder as in step 3. If there was no artifact yet, create one, private, with the title, the icon and all the files this prints, each at the path in `as`. They are the Builder's own pages and code, copied from the repo.

Then declare what is in `uses`, word for word, if the artifact doesn't have it yet.

### 5. Fill it

Read the artifact's database first. If `app/builder` is there, it is filled already: go to the next step.

```bash
node "REPO/CoreBuilder/session/builder.mjs" load --home "PROJECT" --out "TEMP/load"
node "REPO/CoreBuilder/session/builder.mjs" look --home "PROJECT" --live "TEMP/live" --out "TEMP/look"
```

Each command prints a list of documents and the files they are in. Write both lists to the database together, in one call, so that it is never half filled. TEMP/live doesn't have to exist: it is for what is in the database, and nothing is.

### 6. Learn the Builder's messages

Read `REPO/CoreBuilder/guide.html` now, all of it. When the person presses something in the Builder, a message comes to this session. The guide says which messages there are, where each one keeps what was asked, what to do, and how to answer.

Don't connect the artifact before this. If a message says something the guide doesn't have, do nothing and ask the person.

### 7. Connect it and try it

Watch the artifact, if there is a tool for that, so that what is pressed in the Builder wakes this session. If the answer is that it is not armed, it won't: tell the person to write "sent" in this chat after they press something.

Read `app/builder` back from the database. It must have the id and the branch. Then open the artifact and look at it: it must say "No pages yet", with no error. If the browser isn't signed in, don't sign in. Ask the person to open it and tell you what they see.

### 8. Hand it over

Tell the person, briefly:

- the link to the Builder, and where it is in the repo
- that it is committed on this computer, and goes to the repo's origin, such as GitHub, when they press Push on its Repository page. If there is no origin, say that instead
- if the repo is on another branch than the one step 3 printed as `main`, both names: the Builder is committed on the one, and Push sends the work to the other
- if there is unfinished work, that it was left alone
- what you could not do, or did not check

Then ask what they want to design first, and make that page with them.

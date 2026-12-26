# About this fork

A personal fork of [borisovodov/doru](https://github.com/borisovodov/doru),
adapted to one user's needs. Rules set by the owner on 2026-12-26; where they
conflict with AGENTS.md or CONTRIBUTING.md, this file wins.

- **Speed over upstream polish.** The goal is a comfortable app soon, not
  changes packaged for the upstream author. Contacting the author may happen
  later.
- **One branch: `main`.** No feature branches or pull requests.
- **Readable history.** One commit per finished change, with a message that
  says what changed for the user and why.
- **Pushing** happens only when the owner asks for it.
- **Running tests** happens only when the owner asks for it or allows it, unit
  and end-to-end alike.

## Build and install

`~/Developer/build-doru-fork.sh` builds the working tree into
`~/Applications/Doru Fork.app`, quitting the app first and reopening it
afterwards. The owner wants the app restarted after every update. Node.js lives in
`~/.local/node/bin`. Try changes on a copy of the tree, never on
`~/Genealogy/family.doru`.

# `completion`

Generate a shell completion script for Bash, Zsh, or Fish.

```bash
mcpcontract completion bash
mcpcontract completion zsh
mcpcontract completion fish
```

When no shell is supplied, the command detects the current shell.

## Bash

```bash
echo 'eval "$(mcpcontract completion bash)"' >> ~/.bashrc
source ~/.bashrc
```

## Zsh

```bash
mkdir -p ~/.zfunc
mcpcontract completion zsh > ~/.zfunc/_mcpcontract
```

Add `fpath=(~/.zfunc $fpath)` before `compinit` in `.zshrc`.

## Fish

```bash
mcpcontract completion fish > ~/.config/fish/completions/mcpcontract.fish
```

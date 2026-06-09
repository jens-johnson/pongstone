# Shared shell helpers for bin/ scripts.
# Sourced from .envrc and from each individual script.
# Safe to source multiple times.

if [ -n "${__BIN_LIB_LOG_LOADED:-}" ]; then return; fi
__BIN_LIB_LOG_LOADED=1

# --- Colors (only when stdout is a TTY) -------------------------------------
if [ -t 1 ]; then
  __C_RESET=$'\e[0m'
  __C_DIM=$'\e[2m'
  __C_BOLD=$'\e[1m'
  __C_RED=$'\e[31m'
  __C_GREEN=$'\e[32m'
  __C_YELLOW=$'\e[33m'
  __C_BLUE=$'\e[34m'
  __C_CYAN=$'\e[36m'
else
  __C_RESET=''; __C_DIM=''; __C_BOLD=''
  __C_RED=''; __C_GREEN=''; __C_YELLOW=''; __C_BLUE=''; __C_CYAN=''
fi

# --- Logging functions ------------------------------------------------------
log_info()   { printf '%s→%s %s\n' "$__C_CYAN" "$__C_RESET" "$*"; }
log_step()   { printf '\n%s▸%s %s%s%s\n' "$__C_BLUE" "$__C_RESET" "$__C_BOLD" "$*" "$__C_RESET"; }
log_ok()     { printf '%s✓%s %s\n' "$__C_GREEN" "$__C_RESET" "$*"; }
log_warn()   { printf '%s⚠%s %s\n' "$__C_YELLOW" "$__C_RESET" "$*" >&2; }
log_error()  { printf '%s✗%s %s\n' "$__C_RED" "$__C_RESET" "$*" >&2; }
log_dim()    { printf '%s%s%s\n' "$__C_DIM" "$*" "$__C_RESET"; }

# --- Fatal: log and exit ----------------------------------------------------
die() { log_error "$*"; exit 1; }

# --- Banner -----------------------------------------------------------------
print_banner() {
  if [ -f "${PROJECT_ROOT:-.}/.claude/ascii-header.txt" ]; then
    cat "${PROJECT_ROOT:-.}/.claude/ascii-header.txt"
  fi
}

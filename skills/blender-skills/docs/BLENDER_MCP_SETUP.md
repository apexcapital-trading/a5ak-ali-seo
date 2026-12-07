# Blender MCP Setup Guide

Connect [BlenderMCP](https://github.com/ahujasid/blender-mcp) to Cursor or Claude Code so the Blender Skills Pack can execute operations directly in Blender.

## Prerequisites

| Requirement | Version |
|-------------|---------|
| Blender | 3.0+ |
| Python | 3.10+ (3.11 recommended) |
| uv package manager | Latest |

### Install uv (Windows)

```powershell
powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Add uv to PATH:

```powershell
$localBin = "$env:USERPROFILE\.local\bin"
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
[Environment]::SetEnvironmentVariable("Path", "$userPath;$localBin", "User")
```

Restart Cursor/Claude Code after installing.

## Step 1: Install Blender Addon

1. Download [`addon.py`](https://github.com/ahujasid/blender-mcp/raw/main/addon.py) from the BlenderMCP repo
2. 2. Open Blender → **Edit → Preferences → Add-ons**
   3. 3. Click **Install...** → select `addon.py`
      4. 4. Enable **Interface: Blender MCP**
        
         5. Optional: store API keys in **Edit → Preferences → Add-ons → Blender 

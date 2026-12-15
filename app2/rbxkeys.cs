// «وضع روبلوكس»: turns the notes you play into key presses for a Roblox piano.
// Runs inside a PowerShell process the app starts (Add-Type), reads one command per line from the app:
//   d <vk> <shift 0|1>   key down (a black key = Shift + the white key's letter)
//   u <vk>               key up
//   x                    let go of everything
// Keys are only sent while a Roblox window is in front, so nothing gets typed into another program.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;

public static class RbxKeys
{
    [StructLayout(LayoutKind.Sequential)]
    struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }

    [StructLayout(LayoutKind.Explicit, Size = 40)]
    struct INPUT { [FieldOffset(0)] public uint type; [FieldOffset(8)] public KEYBDINPUT ki; }

    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] inputs, int size);
    [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint mapType);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

    const uint KEYEVENTF_KEYUP = 0x0002;
    const ushort VK_SHIFT = 0x10;
    static readonly HashSet<ushort> down = new HashSet<ushort>();
    static bool shiftDown = false;
    static long lastCheck = 0; static bool lastFront = false;
    public static bool AnyWindow = false;

    static INPUT Key(ushort vk, bool up)
    {
        INPUT i = new INPUT(); i.type = 1;
        i.ki.wVk = vk; i.ki.wScan = (ushort)MapVirtualKey(vk, 0);
        i.ki.dwFlags = up ? KEYEVENTF_KEYUP : 0;
        return i;
    }
    public static int Sent = 0; public static string LastErr = "";
    static void Send(params INPUT[] a)
    {
        if (a.Length == 0) return;
        uint n = SendInput((uint)a.Length, a, Marshal.SizeOf(typeof(INPUT)));
        if (n == a.Length) Sent += (int)n; else LastErr = "SendInput " + n + "/" + a.Length + " err " + Marshal.GetLastWin32Error() + " size " + Marshal.SizeOf(typeof(INPUT));
    }

    /* is a Roblox window in front? (the Roblox player, or the Microsoft Store version) checked at most every 250 ms */
    public static bool RobloxInFront()
    {
        if (AnyWindow) return true;
        long now = Environment.TickCount;
        if (now - lastCheck < 250 && now >= lastCheck) return lastFront;
        lastCheck = now;
        try
        {
            uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid);
            string n = Process.GetProcessById((int)pid).ProcessName.ToLowerInvariant();
            lastFront = n.Contains("roblox") || n == "windows10universal";
        }
        catch { lastFront = false; }
        return lastFront;
    }

    public static void ReleaseAll()
    {
        var a = new List<INPUT>();
        foreach (var vk in down) a.Add(Key(vk, true));
        if (shiftDown) { a.Add(Key(VK_SHIFT, true)); shiftDown = false; }
        down.Clear(); Send(a.ToArray());
    }

    public static string Line(string l)
    {
        if (string.IsNullOrEmpty(l)) return "";
        string[] p = l.Trim().Split(' ');
        try
        {
            if (p[0] == "x") { ReleaseAll(); return "ok"; }
            if (p[0] == "any") { AnyWindow = p.Length > 1 && p[1] == "1"; return "ok"; }
            if (p[0] == "ping") return (RobloxInFront() ? "front" : "back") + " " + Sent + (LastErr.Length > 0 ? " " + LastErr : "");
            if (!RobloxInFront()) { if (down.Count > 0 || shiftDown) ReleaseAll(); return "back"; }
            ushort vk = ushort.Parse(p[1]);
            if (p[0] == "d")
            {
                bool shift = p.Length > 2 && p[2] == "1";
                var a = new List<INPUT>();
                if (down.Contains(vk)) a.Add(Key(vk, true));            // pressed again while held: lift first so it sounds again
                if (shift && !shiftDown) a.Add(Key(VK_SHIFT, false));
                if (!shift && shiftDown) a.Add(Key(VK_SHIFT, true));
                a.Add(Key(vk, false));
                if (shift) a.Add(Key(VK_SHIFT, true));                  // Shift only for this key, so the next white key isn't a black one
                shiftDown = false;
                down.Add(vk); Send(a.ToArray()); return "ok";
            }
            if (p[0] == "u") { if (down.Remove(vk)) Send(Key(vk, true)); return "ok"; }
        }
        catch (Exception e) { return "err " + e.Message; }
        return "?";
    }
}

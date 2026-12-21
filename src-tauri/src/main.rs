// Impedisce la finestra console extra su Windows nelle build di release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    memo_male_lib::run()
}

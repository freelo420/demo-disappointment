//! Prints every door pose change in a CS2 demo as JSON.
//! Doors are matched later by spawn position, because round cleanup recreates them.

use std::env;
use std::fs;
use std::process::ExitCode;

use ahash::AHashMap;
use parser::first_pass::parser_settings::ParserInputs;
use parser::first_pass::read_bits::DemoParserError;
use parser::parse_demo::{Parser, ParsingMode};
use parser::second_pass::parser_settings::create_huffman_lookup_table;
use parser::second_pass::world_entities::WorldKind;
use serde_json::json;

fn main() -> ExitCode {
    let mut args = env::args().skip(1);
    let Some(path) = args.next() else {
        eprintln!("usage: door-keys <demo.dem>");
        return ExitCode::from(2);
    };
    match dump(&path) {
        Ok(text) => {
            println!("{text}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}

fn dump(path: &str) -> Result<String, String> {
    let bytes = fs::read(path).map_err(|error| error.to_string())?;
    let huffman = create_huffman_lookup_table();
    let settings = ParserInputs {
        wanted_players: vec![],
        real_name_to_og_name: AHashMap::default(),
        wanted_player_props: vec![],
        wanted_events: vec!["round_freeze_end".into(), "round_officially_ended".into()],
        wanted_other_props: vec![],
        parse_ents: true,
        wanted_ticks: vec![],
        parse_projectiles: false,
        parse_grenades: false,
        parse_world_entities: true,
        parse_weapons: false,
        vector_props_as_lists: false,
        only_header: false,
        list_props: false,
        only_convars: false,
        huffman_lookup_table: &huffman,
        order_by_steamid: false,
        wanted_prop_states: AHashMap::default(),
        fallback_bytes: None,
    };
    let output = Parser::new(settings, ParsingMode::Normal)
        .parse_demo(&bytes)
        .map_err(|error: DemoParserError| error.to_string())?;
    let doors: Vec<_> = output
        .world_entities
        .iter()
        .filter(|record| record.kind == WorldKind::Door)
        .map(|record| {
            json!({
                "tick": record.tick,
                "id": record.entity_id,
                "x": record.x,
                "y": record.y,
                "z": record.z,
                "pitch": record.angles[0],
                "yaw": record.angles[1],
                "roll": record.angles[2],
                "deleted": record.deleted,
            })
        })
        .collect();
    serde_json::to_string(&json!({ "doors": doors })).map_err(|error| error.to_string())
}

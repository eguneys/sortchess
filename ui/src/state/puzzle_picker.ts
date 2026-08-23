import { opposite } from "chessops"

export type FenEval = { fen: string, cp_eval: number }
export const Advantages = ['winning', 'big_advantage', 'slight_advantage', 'equal']
export type Advantage = 'winning' | 'big_advantage' | 'slight_advantage' | 'equal'

export type Color = 'white' | 'black'

export type Range = {
    advantage: Advantage
    color: Color
    min: number
    max: number
}

export function AdvantageOfRange(range: Range) {
    return `${range.advantage} for ${range.color}`
}

export type FenCpEvalAndRange = { fen_cp_eval: FenEval, range: Range }

export const getRegular = async () => {
    const origin = location.origin;
    const response = await fetch(new URL('/games/binned_evals_with_ranges.json', origin));
    const regular: { ranges: Range[], binned_evals: FenEval[][][] } =
        await response.json();
    return regular ?? []
}

export type Difficulty = 'hard' | 'normal' | 'easy'
export type PuzzlePattern = [Advantage, Advantage, Advantage]
export const PuzzlePatterns: Record<Difficulty, PuzzlePattern[]> =
{
    hard: [
        ['equal', 'equal', 'slight_advantage'],
        ['slight_advantage', 'slight_advantage', 'equal'],
        ['slight_advantage', 'slight_advantage', 'big_advantage'],
    ],
    normal: [
        ['equal', 'slight_advantage', 'big_advantage'],
        ['slight_advantage', 'big_advantage', 'winning'],
    ],
    easy: [
        ['equal', 'big_advantage', 'winning'],
        ['equal', 'slight_advantage', 'winning'],
        ['winning', 'winning', 'equal'],
        ['winning', 'winning', 'slight_advantage'],
        ['big_advantage', 'big_advantage', 'equal'],
        ['big_advantage', 'big_advantage', 'slight_advantage'],
    ]
}

export type ColorPattern = [Color, Color, Color]
export const ColorPatterns: ColorPattern[] =
    [
        ['white', 'white', 'white'],
        ['black', 'black', 'black'],
        ['white', 'black', 'black'],
        ['white', 'white', 'black'],
        ['black', 'black', 'white'],
        ['black', 'white', 'black'],
        ['white', 'black', 'white'],
    ]


export const RandomDifficulties: Difficulty[] = [
    'easy', 'easy', 'easy', 'easy',
    'normal', 'normal', 'normal', 'normal', 'normal', 'normal',
    'hard', 'hard',
]

export function pickPatterns(difficulty: Difficulty) {
    let puzzle_pattern = arr_pick(PuzzlePatterns[difficulty])
    let color_pattern = arr_pick(ColorPatterns)

    // deal breaker
    {
        if (puzzle_pattern[0] === puzzle_pattern[1]) {
            color_pattern[0] = opposite(color_pattern[1])
        }
        if (puzzle_pattern[1] === puzzle_pattern[2]) {
            color_pattern[1] = opposite(color_pattern[2])
        }
        if (puzzle_pattern[0] === puzzle_pattern[2]) {
            color_pattern[0] = opposite(color_pattern[2])
        }
    }


    return { puzzle_pattern, color_pattern }
}

export function arr_pick<A>(array: A[]) {
    return arr_shuffle(array.slice(0))[0]
}

export function arr_shuffle<A>(array: Array<A>) {
    let currentIndex = array.length;

    // While there remain elements to shuffle...
    while (currentIndex != 0) {

        // Pick a remaining element...
        let randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;

        // And swap it with the current element.
        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]];
    }
    return array
}

export function randomPuzzlePicker(regular: { ranges: Range[], binned_evals: FenEval[][][] }) {
    let difficulty = arr_pick(RandomDifficulties)
    let { puzzle_pattern, color_pattern } = pickPatterns(difficulty)
    let result = puzzle_pattern.map((pattern, i) => {
        let range_index = regular.ranges.findIndex(_ => _.advantage === pattern && _.color === color_pattern[i])

        let range = regular.ranges[range_index]
        let binned_eval = regular.binned_evals[range_index]

        let bin = arr_pick(binned_eval.slice(0))

        let fen_cp_eval = arr_pick(bin)

        return { range, fen_cp_eval }
    })
    arr_shuffle(result)
    return result as [FenCpEvalAndRange, FenCpEvalAndRange, FenCpEvalAndRange]
}

export function HintsOfPuzzles(SelectPuzzles: FenCpEvalAndRange[]) {
    return arr_shuffle(SelectPuzzles.map(puzzle => AdvantageOfRange(puzzle.range)))
}
import { Accessor, createMemo, createProjection, createSignal, createStore, Setter, Show, StoreSetter } from "solid-js";
import GameInfoCard from "../../components/GameInfoCard";
import { getRegular, HintsOfPuzzles, randomPuzzlePicker } from "../../state/puzzle_picker";
import SortChess3WithRankings, { createSortChess3RankingComputation } from "../../components/SortChess3WithRankings";
import Hint3Regular from "../../components/Hint3Regular";

import '../Regular.scss'
import './Risk.scss'

type Confidence = 'all-in' | 'sure' | 'not-sure'

export default function Risk() {
    const Regular = createMemo(() => getRegular())

    const [triggerNext, setTriggerNext] = createSignal(undefined, { equals: false })

    const SelectPuzzles = createMemo(() => {
        triggerNext()
        let regular = Regular()
        return randomPuzzlePicker(regular)
    })

    const sortChess3Computation = createMemo(() => createSortChess3RankingComputation({ selectPuzzles: SelectPuzzles() }))
    const sortChess3State = createMemo(() => sortChess3Computation()[0])

    const checkResult = (confidence: Confidence) => {
        let state = sortChess3State()

        const NOT_SURE_COST_PERCENTAGE = 0.3
        const SURE_COST_PERCENTAGE = 0.5
        const HINT_COST_PERCENTAGE = 0.1;
        if (state.isCorrect) {
            let winnings = 0
            switch (confidence) {
                case 'all-in': {
                    winnings = stackChips()
                } break
                case 'sure': {
                    winnings = stackChips() * SURE_COST_PERCENTAGE
                } break
                case 'not-sure': {
                    winnings = stackChips() * NOT_SURE_COST_PERCENTAGE
                }
            }
            if (hintRevealed()) {
                winnings -= winnings * HINT_COST_PERCENTAGE
            }
            deduct(winnings)
        }

        const SEMI_ALL_IN_COST_PERCENTAGE = 0.65
        const SEMI_NOT_SURE_COST_PERCENTAGE = 0.1
        const SEMI_SURE_COST_PERCENTAGE = 0.35
        if (state.isSemiCorrect) {
            let winnings = 0
            switch (confidence) {
                case 'all-in': {
                    winnings = -stackChips() * SEMI_ALL_IN_COST_PERCENTAGE
                } break
                case 'sure': {
                    winnings = -stackChips() * SEMI_SURE_COST_PERCENTAGE
                } break
                case 'not-sure': {
                    winnings = -stackChips() * SEMI_NOT_SURE_COST_PERCENTAGE
                }
            }
            if (hintRevealed()) {
                winnings -= winnings * HINT_COST_PERCENTAGE
            }
            deduct(winnings)
        }
        if (state.isTotallyWrong) {
            let winnings = 0
            switch (confidence) {
                case 'all-in': {
                    winnings = stackChips()
                } break
                case 'sure': {
                    winnings = stackChips() * SURE_COST_PERCENTAGE
                } break
                case 'not-sure': {
                    winnings = stackChips() * NOT_SURE_COST_PERCENTAGE
                }
            }
            if (hintRevealed()) {
                winnings -= winnings * HINT_COST_PERCENTAGE
            }
            deduct(-winnings)
        }

        setRevealed(true)

        let outcome: Outcome = state.isCorrect ? 'isCorrect' : state.isSemiCorrect ? 'isSemiCorrect' : 'totallyWrong'
        setHistory(_ => [..._, { confidence, outcome }])

        queueMicrotask(() => {
            if (nbPuzzlesLeft() === 0) {
                addRun(history(), stackChips())
            }
        })
    }

    const playAgain = () => {
        setHistory([])
        setStackChips(STARTING_STACK)

        setRevealed(false)
        setHintRevealed(false)
        setTriggerNext()
    }

    const nextPuzzle = () => {
        setRevealed(false)
        setHintRevealed(false)
        setTriggerNext()
    }

    const [hintRevealed, setHintRevealed] = createSignal(false)

    const hints = createMemo(() => {
        return HintsOfPuzzles(SelectPuzzles())
    })

    const [revealed, setRevealed] = createSignal(false)


    const STARTING_STACK = 100
    const [stackChips, setStackChips] = createSignal(STARTING_STACK)
    const [deductFloatFeedback, setDeductFloatFeedback] = createSignal(0)
    const [showFloatFeedback, setShowFloatFeedback] = createSignal(false)

    const deduct = (chips: number) => {
        setStackChips(Math.max(STARTING_STACK, stackChips() + chips))
        setDeductFloatFeedback(chips)
        setShowFloatFeedback(true)
        setTimeout(() => {
            setShowFloatFeedback(false)
        }, 1000)
    }

    type Outcome = 'isCorrect' | 'isSemiCorrect' | 'totallyWrong'
    type RoundResult = { confidence: Confidence, outcome: Outcome }
    type RiskScore = { history: RoundResult[], score: number, date: number }
    type RiskState = {
        runs: RiskScore[]
    }
    const [state, setState] = makePersisted(createStore<RiskState>({
        runs: []
    }), '.sortchess.risk.store.v1')

    const [history, setHistory] = createSignal<RoundResult[]>([])
    const addRun = (history: RoundResult[], score: number) => {
        setState(state => {
            state.runs = state.runs.filter(_ => _.date >= Date.now() - 1000 * 60 * 60 * 24 * 7)
            state.runs.push({ history, score, date: Date.now() })
        })
    }
    const nbPuzzlesLeft = createMemo(() => 10 - history().length)

    const dailyBestStackChips = createMemo(() => { return bestSince(1000 * 60 * 60 * 24) })
    const overallBestStackChips = createMemo(() => { return bestSince(1000 * 60 * 60 * 24 * 7) })

    function bestSince(since: number) {
        let runs = state.runs.filter(_ => _.date > Date.now() - since)

        let maxRun: RiskScore | undefined
        for (let run of runs) {
            if (maxRun === undefined || run.score > maxRun.score) {
                maxRun = run
            }
        }

        return maxRun?.score ?? 0
    }

    const runAccuracy = (run: RoundResult[]) => {


        let accuracyTotal = 0
        for (let result of run) {
            if (result.outcome === 'isCorrect') {
                accuracyTotal += 4
            }
            if (result.outcome === 'isSemiCorrect') {
                accuracyTotal += 1
            }
        }
        return ((accuracyTotal / 4) / run.length) * 100

    }

    return (<>
        <div class='regular-wrapper risk-wrapper'>
            <div class='info-wrapper'>
                <GameInfoCard date={new Date()} id="abc" />
            </div>

            <SortChess3WithRankings revealed={revealed()} computation={sortChess3Computation()} />
            <div class='actions'>
                <div class='info-and-hint'>
                    <Show when={!hintRevealed()}>
                        <p class='basic-info'>
                            <strong><small>Rank positions by how much white is better</small></strong>
                            <small>Always white to move</small>
                        </p>
                    </Show>
                    <Hint3Regular revealed={revealed()} hintRevealed={hintRevealed()} hints={hints()} onRevealed={() => setHintRevealed(true)} />
                </div>
                <Show when={nbPuzzlesLeft() > 0} fallback={
                    <div class='wager-round-result'>
                        <span class='complete-text'>Run Complete!</span>

                        <div class='wager-stats'>
                            <span class='text-nowrap score'>Score: ${stackChips().toFixed(1)}</span>
                            <span class='text-nowrap accuracy'>Accuracy: {runAccuracy(history()).toFixed(1)}%</span>
                            <span class='text-nowrap'>Daily Best: ${dailyBestStackChips().toFixed(1)}</span>
                            <span class='text-nowrap'>Overall Best: ${overallBestStackChips().toFixed(1)}</span>
                        </div>

                    </div>
                }>
                    <div class='wager-stack-group'>
                        <div class='round'>
                            <span class='text-lg text-blue text-bold'> {nbPuzzlesLeft()}</span> <span>puzzles left</span>
                        </div>
                        <div class='wager-stack'>
                            Your Stack <span class={['stack-chips', { flash: showFloatFeedback(), lose: showFloatFeedback() && deductFloatFeedback() < 0, win: showFloatFeedback() && deductFloatFeedback() > 0 }]}>{stackChips().toFixed(1)}$</span>
                            <span class={['float-feedback', { show: showFloatFeedback(), lose: deductFloatFeedback() < 0, win: deductFloatFeedback() > 0 }]}>
                                {showFloatFeedback() ? deductFloatFeedback().toFixed(1) : ''}
                            </span>
                        </div>
                    </div>
                </Show>
                <div class='wager-button-group'>
                    <Show when={revealed()} fallback={
                        <div class='wager-buttons'>
                            <button onClick={() => checkResult('not-sure')}>Not Sure</button>
                            <button onClick={() => checkResult('sure')}>Sure</button>
                            <button onClick={() => checkResult('all-in')}>All In</button>
                        </div>
                    }>
                        <div class='filler'></div>
                        <Show when={nbPuzzlesLeft() > 0} fallback={
                            <button class='next-button' onClick={playAgain}>{'Play again'}</button>
                        }>
                            <button class='next-button' onClick={nextPuzzle}>{'Next Puzzle'}</button>
                        </Show>
                    </Show>
                </div>
            </div>
            <div class='info'>
                <h2>How Risk Chess Works?</h2>
                <p>
                    You still sort 3 chess positions but instead of submitting to get a result:
                </p>
                <p>
                    You start with a stack of chips and wager on how confident you are with your submission.
                </p>
                <p>
                    Grow your stack in 10 puzzles to get a high score.
                </p>
                <p>
                    <small>Use hints for a percentage of your wager winnings.</small>
                </p>
            </div>
        </div >
    </>)
}

function makePersisted<A>(store: [Readonly<A>, StoreSetter<A>], name: string): [Readonly<A>, StoreSetter<A>] {

    const setState = (fn: (state: A) => void | A) => {
        store[1](fn)

        let result = store[0]

        queueMicrotask(() => {
            localStorage.setItem(name, JSON.stringify(result))
        })
    }

    let initial = localStorage.getItem(name)
    if (initial !== null) {
        queueMicrotask(() => {
            setState(() => JSON.parse(initial))
        })
    }

    return [store[0], setState]
}
import { Title } from "@solidjs/meta";
import PlaySortChessHeader from "../components/PlaySortChessHeader";
import Footer from "../components/Footer";
import { Router } from "../router";

export default function About() {
    return (
        <main class='about-main google-sans-flex-450'>
            <Title>Sort Chess - About </Title>
            <PlaySortChessHeader />
            <div class='regular-wrapper'>
                <h2>About Sort Chess</h2>
                <p>
                    Sort Chess is about sorting 3 chess positions by the Stockfish Evaluations.
                </p>
                <p>
                    It comes with a bunch of game modes such as Risk Mode, Story Mode, Daily Puzzles, Countdown Mode and Regular Sort Chess 3.
                </p>
                <p>
                    It is a Local-First app with no backend and no user tracking.
                </p>
                <p>
                    Happy Sorting and Enjoy!
                </p>
                <a class='text-md' href={Router.paths()}>Back To Home</a>
            </div>
            <Footer />
        </main>
    );
}


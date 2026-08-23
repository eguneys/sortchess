import { Title } from '@solidjs/meta';
import { Loading } from 'solid-js';
import { Router } from './router';
import './index.scss'
import './App.scss';
import PlaySortChessHeader from './components/PlaySortChessHeader';
import GameInfoCard from './components/GameInfoCard';

// The app root: the router and the site-wide layout live here. Pages are
// the modules under src/routes.
export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>Sort Chess</Title>
          <div class='main-wrapper'>
            <Loading fallback={
              <main class='home-main google-sans-flex-450'>
                <Title>Sort Chess - Play Sort Chess</Title>
                <PlaySortChessHeader />
                <div class='regular-wrapper'>
                  <div class='info-wrapper'>
                    <GameInfoCard date={new Date()} id="abc" />
                  </div>


                  <h1 class='text-grey flex-col-center'>Loading...</h1>
                </div>
              </main>
            }>{props.children}</Loading>
          </div>
        </>
      )}
    </Router>
  );
}

# How's the weather, Seattle?

[Live link.](https://sojeri.github.io/howsTheWeatherSeattle)

Note that you will always get the Seattle skyline but aren't actually stuck with our weather. You can override the default location (& also units if you prefer metric!) with URL params. Use `zip=your-favorite-postal-code` or `latitude=###&longitude=###` (or `lat`/`long`) to get weather for a different location. The weather API backing this uses country code us by default, so if your zip is outside the US you'll need to add a country code, eg `country=cn`. Use `units=metric` to get degrees Celsius rather than Farenheit.

Examples using zip:

- [Calgary, AB, Canada.](https://sojeri.github.io/howsTheWeatherSeattle?zip=T2H&country=ca&units=metric)

- [Berlin, DE](https://sojeri.github.io/howsTheWeatherSeattle?zip=10117&country=de&units=metric)

- [Taitoku, Tokyo, Japan](https://sojeri.github.io/howsTheWeatherSeattle?zip=111-0032&country=jp&units=metric)

Examples using lat/long coordinates:

- [Jose P Rizal Bridge, Seattle, US (location from which where the skyline view is based)](https://sojeri.github.io/howsTheWeatherSeattle?latitude=47.594&longitude=-122.317)

- [Incheon, Korea](https://sojeri.github.io/howsTheWeatherSeattle?lat=37.461&long=126.705&units=metric)

- [Medellin, Colombia](https://sojeri.github.io/howsTheWeatherSeattle?lat=6.27708&long=-75.54966)

In case you need it, [here is a list of country codes](https://www.iban.com/country-codes). (Use the 2 letter / alpha 2 designation with this app.)

## What APIs are being used?

API endpoint                    | what data I get from it
--------------------------------|------------------------
https://api.openweathermap.org/data/2.5/weather       | most current weather info
https://api.openweathermap.org/data/2.5/air_pollution | air quality index only
https://www.openuv.io/                                | ultraviolet index only
https://api.sunrise-sunset.org/v2                     | moon data including moonrise and moonset

### What am I faking?

data that isn't from API (yet?)   | what's being done instead or what affect does this have on the accuracy of data in the app
----------------------------------|------------------------------------------------------------------------------
ANY of the above APIs if they hit usage limits | I am on free plans, so if my little seattle skyline actually gets real usage, it would fall back to hard-coded API results. this should be pretty visually apparent in the weather data, since it would show 52F and snowing.
elevation (needed for UV index)   | API defaults to sea level, so the farther a location is from that, the farther the UV index is off. this biases the UV index down, eg farther from sea level, the sun is more powerful and UV index higher.
great wheel open (lit & spinning) | using hard-coded values & comparing that against local times for the latitude/longitude. or... it might be UTC server time. I need to investigate.


## What even is this?

Inspired by the 100 days of CSS challenge -- specifically, inspired by day 9 -- I wanted to make a little widget that shows the current state of Seattle's weather.

## If I want to play with it myself, what should I do after cloning?

To load the current assets, open this project's [index.html](./index.html) in your favorite browser. Set breakpoints & muck about with CSS, etc to your heart's desire.

To install dependencies:

```
yarn
```

To bundle the scripts once:

```
yarn build
```

To bundle the scripts every time you change a file eventually imported through `src/index.js`:

```
yarn build:watch
```

To see random notes I've left for myself

```
yarn todo
```

To run the tests, you'll have to write some first. Poor choices that will come back to haunt me include.... @\_@

To see my loose to do list:

-   [check out the issues in this repository](https://github.com/sojeri/howsTheWeatherSeattle/issues)

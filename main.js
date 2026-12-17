const carCanvas = document.getElementById("carCanvas");
carCanvas.width = 200;
const networkCanvas = document.getElementById("networkCanvas");
networkCanvas.width = 350;

const carCtx = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");
const road = new Road(carCanvas.width / 2, carCanvas.width * 0.9);
const laneCenter = road.getLaneCenter(1);

const N = 1000;
const cars = generateCars(N);

let bestCar = cars[0];
let generation = Number(localStorage.getItem("generation")) || 1;
if (localStorage.getItem("nextGeneration") === "true") {
    generation++;
    localStorage.setItem("generation", generation);
    localStorage.removeItem("nextGeneration");
}
updateGenerationCounter();

const savedBrain = localStorage.getItem("bestBrain");
const savedSecondBrain = localStorage.getItem("secondBrain");
if (savedBrain) {
    const parentA = JSON.parse(savedBrain);
    const parentB = savedSecondBrain ? JSON.parse(savedSecondBrain) : parentA;
    const offspringCount = Math.max(1, Math.floor(cars.length * 0.9));
    cars[0].brain = JSON.parse(savedBrain);

    for (let i = 1; i < offspringCount; i++) {
        cars[i].brain = NeuralNetwork.crossover(parentA, parentB);
        NeuralNetwork.mutate(cars[i].brain, 0.2);
    }
}

const traffic = [
    new Car(road.getLaneCenter(1), -100, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -500, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -670, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -850, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -1000, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -2000, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -1250, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -900, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -621, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(0), -768, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(1), -300, 30, 50, "DUMMY", 2),
    new Car(road.getLaneCenter(2), -700, 30, 50, "DUMMY", 2)
];

animate();

function save() {
    const rankedCars = [...cars].sort((a, b) => a.y - b.y);
    bestCar = rankedCars[0];
    localStorage.setItem("bestBrain", JSON.stringify(bestCar.brain));
    if (rankedCars[1]) {
        localStorage.setItem("secondBrain", JSON.stringify(rankedCars[1].brain));
    }
    localStorage.setItem("nextGeneration", "true");
}

function discard() {
    localStorage.removeItem("bestBrain");
    localStorage.removeItem("secondBrain");
    localStorage.removeItem("generation");
    localStorage.removeItem("nextGeneration");
    generation = 1;
    updateGenerationCounter();
}

function updateGenerationCounter() {
    document.getElementById("generationCounter").textContent = `generation: ${generation}`;
}

function generateCars(count) {
    const generatedCars = [];
    for (let i = 0; i < count; i++) {
        generatedCars.push(new Car(laneCenter, 100, 30, 50, "AI"));
    }
    return generatedCars;
}

function animate(time) {
    for (let i = 0; i < traffic.length; i++) {
        traffic[i].update(road.borders, []);
    }
    for (let i = 0; i < cars.length; i++) {
        cars[i].update(road.borders, traffic);
    }
    bestCar = cars.reduce(
        (best, car) => car.y < best.y ? car : best,
        cars[0]
    );

    carCanvas.height = window.innerHeight;
    networkCanvas.height = window.innerHeight;
    carCtx.save();
    carCtx.translate(0, -bestCar.y + carCanvas.height * 0.7);

    road.draw(carCtx);
    for (let i = 0; i < traffic.length; i++) {
        traffic[i].draw(carCtx, "red");
    }
    carCtx.globalAlpha = 0.2;
    for (let i = 0; i < cars.length; i++) {
        cars[i].draw(carCtx, "#f28a2e");
    }
    carCtx.globalAlpha = 1;
    bestCar.draw(carCtx, "#f28a2e", true);
    carCtx.restore();

    networkCtx.lineDashOffset = -time / 80;
    Visualizer.drawNetwork(networkCtx, bestCar.brain);
    requestAnimationFrame(animate);
}

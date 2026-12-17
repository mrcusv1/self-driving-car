class NeuralNetwork {
    constructor(neuronCounts) {
        this.levels = [];
        for (let i = 0; i < neuronCounts.length - 1; i++) {
            this.levels.push(new Level(neuronCounts[i], neuronCounts[i + 1]));
        }
    }

    static feedForward(givenInputs, network) {
        let outputs = Level.feedForward(givenInputs, network.levels[0]);
        for (let i = 1; i < network.levels.length; i++) {
            outputs = Level.feedForward(outputs, network.levels[i]);
        }
        return outputs;
    }
//this is the crossover mutation method which getsd the best gene of the top 2 cars and creates a new generation based on that
    static crossover(parentA, parentB) {
        if (parentA.levels.length !== parentB.levels.length) {
            throw new Error("Cannot cross networks with different layer counts.");
        }

        const child = JSON.parse(JSON.stringify(parentA));
        for (let i = 0; i < child.levels.length; i++) {
            const childLevel = child.levels[i];
            const parentBLevel = parentB.levels[i];
            if (
                childLevel.biases.length !== parentBLevel.biases.length ||
                childLevel.weights.length !== parentBLevel.weights.length
            ) {
                throw new Error("Cannot cross networks with different layer shapes.");
            }

            for (let j = 0; j < childLevel.biases.length; j++) {
                childLevel.biases[j] = Math.random() < 0.5
                    ? parentA.levels[i].biases[j]
                    : parentBLevel.biases[j];
            }

            for (let j = 0; j < childLevel.weights.length; j++) {
                if (childLevel.weights[j].length !== parentBLevel.weights[j].length) {
                    throw new Error("Cannot cross networks with different layer shapes.");
                }
                for (let k = 0; k < childLevel.weights[j].length; k++) {
                    childLevel.weights[j][k] = Math.random() < 0.5
                        ? parentA.levels[i].weights[j][k]
                        : parentBLevel.weights[j][k];
                }
            }
        }
        return child;
    }

    static mutate(network, amount = 1) {
        network.levels.forEach(level => {
            for (let i = 0; i < level.biases.length; i++) {
                level.biases[i] = lerp(
                    level.biases[i],
                    Math.random() * 2 - 1,
                    amount

                )
            }

            for (let i = 0; i < level.weights.length; i++) {
                for (let j = 0; j < level.weights[i].length; j++) {
                    level.weights[i][j] = lerp(
                        level.weights[i][j],
                        Math.random() * 2 - 1,
                        amount
                    );
                }
            }
        });
    }

}




//This creates the input,output, and bias
class Level {
    constructor(inputCount, outputCount) {
        this.inputs = new Array(inputCount);
        this.outputs = new Array(outputCount);
        this.biases = new Array(outputCount);

        this.weights = [];
        for (let i = 0; i < inputCount; i++) {
            this.weights[i] = new Array
                (outputCount);
        }

        Level.#randomize(this);
    }

    static #randomize(level) {
        for (let i = 0; i < level.inputs.length; i++) {
            for (let j = 0; j < level.outputs.length; j++) {
                level.weights[i][j] = Math.random() * 2 - 1;
            }
        }
        for (let i = 0; i < level.biases.length; i++) {
            level.biases[i] = Math.random() * 2 - 1;
        }
    }

    static feedForward(givenInputs, level) {
        for (let i = 0; i < level.inputs.length; i++) {
            level.inputs[i] = givenInputs[i];
        }

        for (let i = 0; i < level.outputs.length; i++) {
            let sum = 0;
            for (let j = 0; j < level.inputs.length; j++) {
                sum += level.inputs[j] * level.weights[j][i];
            }
            if (sum > level.biases[i]) {
                level.outputs[i] = 1;
            }
            else {
                level.outputs[i] = 0;
            }
        }
        return level.outputs;
    }
}
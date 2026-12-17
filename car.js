let carSprite = null;
const carSpriteImage = new Image();
carSpriteImage.onload = () => {
    const spriteCanvas = document.createElement("canvas");
    spriteCanvas.width = carSpriteImage.naturalWidth;
    spriteCanvas.height = carSpriteImage.naturalHeight;
    const spriteCtx = spriteCanvas.getContext("2d");
    spriteCtx.drawImage(carSpriteImage, 0, 0);

    const imageData = spriteCtx.getImageData(0, 0, spriteCanvas.width, spriteCanvas.height);
    const pixels = imageData.data;
    const visited = new Uint8Array(spriteCanvas.width * spriteCanvas.height);
    const stack = new Int32Array(visited.length);
    let stackSize = 0;

    const isBackground = index => {
        const pixel = index * 4;
        const red = pixels[pixel];
        const green = pixels[pixel + 1];
        const blue = pixels[pixel + 2];
        return pixels[pixel + 3] < 16 ||
            (Math.min(red, green, blue) > 150 &&
                Math.max(red, green, blue) - Math.min(red, green, blue) < 24);
    };
    const addBackgroundPixel = index => {
        if (visited[index]) return;
        visited[index] = 1;
        if (isBackground(index)) {
            pixels[index * 4 + 3] = 0;
            stack[stackSize++] = index;
        }
    };

    for (let x = 0; x < spriteCanvas.width; x++) {
        addBackgroundPixel(x);
        addBackgroundPixel((spriteCanvas.height - 1) * spriteCanvas.width + x);
    }
    for (let y = 0; y < spriteCanvas.height; y++) {
        addBackgroundPixel(y * spriteCanvas.width);
        addBackgroundPixel(y * spriteCanvas.width + spriteCanvas.width - 1);
    }

    while (stackSize > 0) {
        const index = stack[--stackSize];
        const x = index % spriteCanvas.width;
        const y = Math.floor(index / spriteCanvas.width);
        if (x > 0) addBackgroundPixel(index - 1);
        if (x < spriteCanvas.width - 1) addBackgroundPixel(index + 1);
        if (y > 0) addBackgroundPixel(index - spriteCanvas.width);
        if (y < spriteCanvas.height - 1) addBackgroundPixel(index + spriteCanvas.width);
    }

    spriteCtx.putImageData(imageData, 0, 0);
    carSprite = spriteCanvas;
};
carSpriteImage.onerror = () => console.error("Unable to load car.png for AI cars.");
carSpriteImage.src = "car.png";

class Car {
    constructor(x, y, width, height, controlType, maxSpeed = 4) {
        this.x = x
        this.y = y
        this.width = width
        this.height = height

        this.speed = 0;
        this.acceleration = 0.2;
        this.maxSpeed = maxSpeed;
        this.friction = 0.04;

        this.angle = 0;

        this.damaged=false;

        this.useBrain=controlType=="AI";

        if(controlType!="DUMMY")
        {
            this.sensor = new Sensor(this);
            this.brain = new NeuralNetwork([this.sensor.rayCount,6, 4]); //this is the output and input layer of the neural network
        }
        this.controls = new Controls(controlType);
    }
    //This keeps the update function clean and organized by separating the movement logic into a private method. adding on this creates an offset
    update(roadBorders,traffic) {
        if( !this.damaged)
        {
            this.#move();
            this.polygon = this.#createPolygon();
            this.damaged = this.#assessDamage(roadBorders,traffic);
        }
        if(this.sensor)
        {
            this.sensor.update(roadBorders,traffic);
            const offsets=this.sensor.readings.map(s=>s==null?0:1-s.offset);
            const outputs=NeuralNetwork.feedForward(offsets,this.brain);
           
            if (this.useBrain)
        {
            this.controls.forward=outputs[0];
            this.controls.left=outputs[1];
            this.controls.right=outputs[2];
            this.controls.reverse=outputs[3];
        }
        }
       
    }

    #assessDamage(roadBorders,traffic) {
        for (let i = 0; i < roadBorders.length; i++) {
            if (polyIntersect(this.polygon, roadBorders[i])) {
                return true;
            }
        }
        for (let i = 0; i < traffic.length; i++) {
            if (polyIntersect(this.polygon, traffic[i].polygon)) {
                return true;
            }
        }
        return false;
    }
    #createPolygon() {
        const points = [];
        const rad=Math.hypot(this.width, this.height) /2;
        const alpha=Math.atan2(this.width, this.height);
        points.push({
            x:this.x-Math.sin(this.angle-alpha)*rad,
            y:this.y-Math.cos(this.angle-alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(this.angle+alpha)*rad,
            y:this.y-Math.cos(this.angle+alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(Math.PI+this.angle-alpha)*rad,
            y:this.y-Math.cos(Math.PI+this.angle-alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(Math.PI+this.angle+alpha)*rad,
            y:this.y-Math.cos(Math.PI+this.angle+alpha)*rad
        });
        return points;
    }
    #move() {
        //This updates the cars speed
        if (this.controls.forward) {
            this.speed += this.acceleration;
        }
        if (this.controls.reverse) {
            this.speed -= this.acceleration;
        }
        if (this.speed > this.maxSpeed) {
            this.speed = this.maxSpeed;
        }
        if (this.speed < -this.maxSpeed / 2) {
            this.speed = -this.maxSpeed / 2;
        }
        if (this.speed > 0) {
            this.speed -= this.friction;
        }
        if (this.speed < 0) {
            this.speed += this.friction;
        }

        //This updates the position speed and angle
        if (Math.abs(this.speed) < this.friction) {
            this.speed = 0;
        }
        if (this.speed != 0) {
            const flip = this.speed > 0 ? 1 : -1;
        
            if (this.controls.left) {
                this.angle += 0.02 * flip;
            }
            if (this.controls.right) {
                this.angle -= 0.02 * flip;
            }

            this.x -= Math.sin(this.angle) * this.speed;

            this.y -= Math.cos(this.angle) * this.speed;

        }
    }

    draw(ctx,color,drawSensor=false){
        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(-this.angle);

        if(this.useBrain && carSprite){
            ctx.drawImage(
                carSprite,
                -this.width/2,
                -this.height/2,
                this.width,
                this.height
            );
            if(this.damaged){
                ctx.globalCompositeOperation="source-atop";
                ctx.globalAlpha*=0.6;
                ctx.fillStyle="red";
                ctx.fillRect(-this.width/2,-this.height/2,this.width,this.height);
            }
        }else{
            const bodyColor=this.damaged?"#8b1e1e":color;
            const wheelWidth=this.width*0.2;
            const wheelHeight=this.height*0.24;

            ctx.fillStyle="#202020";
            for(const x of [-this.width*0.4,this.width*0.2]){
                for(const y of [-this.height*0.34,this.height*0.18]){
                    ctx.fillRect(x,y,wheelWidth,wheelHeight);
                }
            }

            ctx.fillStyle=bodyColor;
            ctx.beginPath();
            ctx.moveTo(-this.width*0.18,-this.height*0.5);
            ctx.lineTo(this.width*0.18,-this.height*0.5);
            ctx.quadraticCurveTo(this.width*0.42,-this.height*0.5,this.width*0.46,-this.height*0.32);
            ctx.lineTo(this.width*0.43,this.height*0.38);
            ctx.quadraticCurveTo(this.width*0.4,this.height*0.5,this.width*0.25,this.height*0.5);
            ctx.lineTo(-this.width*0.25,this.height*0.5);
            ctx.quadraticCurveTo(-this.width*0.4,this.height*0.5,-this.width*0.43,this.height*0.38);
            ctx.lineTo(-this.width*0.46,-this.height*0.32);
            ctx.quadraticCurveTo(-this.width*0.42,-this.height*0.5,-this.width*0.18,-this.height*0.5);
            ctx.fill();

            ctx.fillStyle="#263746";
            ctx.beginPath();
            ctx.moveTo(-this.width*0.27,-this.height*0.3);
            ctx.lineTo(this.width*0.27,-this.height*0.3);
            ctx.lineTo(this.width*0.22,-this.height*0.02);
            ctx.lineTo(-this.width*0.22,-this.height*0.02);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(-this.width*0.22,this.height*0.08,this.width*0.44,this.height*0.2);

            ctx.fillStyle="#ffe7a3";
            ctx.fillRect(-this.width*0.25,-this.height*0.46,this.width*0.12,this.height*0.05);
            ctx.fillRect(this.width*0.13,-this.height*0.46,this.width*0.12,this.height*0.05);
        }

        ctx.restore();

        if(this.sensor && drawSensor) {
            this.sensor.draw(ctx);
        }
    }
    }
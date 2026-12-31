(function () {
  if (typeof THREE === 'undefined') return;

  class GLTFLoader extends THREE.Loader {
    constructor(manager) {
      super(manager);
      this.dracoLoader = null;
    }

    load(url, onLoad, onProgress, onError) {
      const scope = this;
      const resourcePath = this.resourcePath || THREE.LoaderUtils.extractUrlBase(url);
      const loader = new THREE.FileLoader(this.manager);
      loader.setPath(this.path);
      loader.setResponseType('arraybuffer');
      loader.setRequestHeader(this.requestHeader);
      loader.setWithCredentials(this.withCredentials);

      loader.load(url, function (data) {
        try {
          scope.parse(data, resourcePath, function (gltf) {
            if (onLoad) onLoad(gltf);
          }, onError);
        } catch (e) {
          if (onError) onError(e);
          else console.error(e);
          scope.manager.itemError(url);
        }
      }, onProgress, onError);
    }

    parse(data, path, onLoad, onError) {
      let json, binBuffer = null;
      if (typeof data === 'string') {
        json = JSON.parse(data);
      } else {
        const headerView = new DataView(data, 0, 12);
        const magic = headerView.getUint32(0, true);
        if (magic === 0x46546C67) {
          let offset = 12;
          const totalLength = headerView.getUint32(8, true);
          while (offset < totalLength) {
            const chunkHeader = new DataView(data, offset, 8);
            const chunkLength = chunkHeader.getUint32(0, true);
            const chunkType = chunkHeader.getUint32(4, true);
            const chunkData = data.slice(offset + 8, offset + 8 + chunkLength);
            if (chunkType === 0x4E4F534A) {
              json = JSON.parse(new TextDecoder().decode(chunkData));
            } else if (chunkType === 0x004E4942) {
              binBuffer = chunkData;
            }
            offset += 8 + chunkLength;
          }
        } else {
          json = JSON.parse(new TextDecoder().decode(data));
        }
      }

      const parser = new GLTFParser(json, binBuffer, path);
      parser.parse(onLoad, onError);
    }
  }

  class GLTFParser {
    constructor(json, binBuffer, path) {
      this.json = json || {};
      this.binBuffer = binBuffer;
      this.path = path;
      this.cache = {};
    }

    getBufferView(index) {
      const bv = this.json.bufferViews[index];
      const byteOffset = bv.byteOffset || 0;
      const byteLength = bv.byteLength || 0;
      return this.binBuffer.slice(byteOffset, byteOffset + byteLength);
    }

    getAccessor(index) {
      const key = 'acc_' + index;
      if (this.cache[key]) return this.cache[key];
      const acc = this.json.accessors[index];
      const bv = this.json.bufferViews[acc.bufferView || 0];
      const itemSizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
      const typedArrays = {
        5120: Int8Array, 5121: Uint8Array, 5122: Int16Array,
        5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array
      };
      const itemSize = itemSizes[acc.type];
      const TypedArray = typedArrays[acc.componentType];
      const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      const array = new TypedArray(this.binBuffer, byteOffset, acc.count * itemSize);
      const attr = new THREE.BufferAttribute(array, itemSize, acc.normalized === true);
      this.cache[key] = attr;
      return attr;
    }

    async getTexture(index) {
      const key = 'tex_' + index;
      if (this.cache[key]) return this.cache[key];
      const texDef = this.json.textures[index];
      const imgDef = this.json.images[texDef.source];
      const texture = new THREE.Texture();
      texture.flipY = false;
      texture.encoding = THREE.sRGBEncoding;

      if (imgDef.bufferView !== undefined) {
        const buf = this.getBufferView(imgDef.bufferView);
        const blob = new Blob([buf], { type: imgDef.mimeType || 'image/png' });
        const url = URL.createObjectURL(blob);
        await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            texture.image = img;
            texture.needsUpdate = true;
            URL.revokeObjectURL(url);
            resolve();
          };
          img.onerror = resolve;
          img.src = url;
        });
      }
      this.cache[key] = texture;
      return texture;
    }
    async getMaterial(index) {
      if (index === undefined || !this.json.materials) {
        return new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.5, metalness: 0.3 });
      }
      const key = 'mat_' + index;
      if (this.cache[key]) return this.cache[key];
      const matDef = this.json.materials[index];
      const pbr = matDef.pbrMetallicRoughness || {};
      const params = {
        metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.4,
        roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.5,
        side: matDef.doubleSided ? THREE.DoubleSide : THREE.FrontSide
      };
      if (pbr.baseColorFactor) {
        params.color = new THREE.Color().fromArray(pbr.baseColorFactor);
        if (pbr.baseColorFactor[3] < 1) {
          params.transparent = true;
          params.opacity = pbr.baseColorFactor[3];
        }
      }
      if (pbr.baseColorTexture) {
        params.map = await this.getTexture(pbr.baseColorTexture.index);
      }
      if (matDef.emissiveFactor) {
        params.emissive = new THREE.Color().fromArray(matDef.emissiveFactor);
      }
      if (matDef.emissiveTexture) {
        params.emissiveMap = await this.getTexture(matDef.emissiveTexture.index);
      }
      const mat = new THREE.MeshStandardMaterial(params);
      this.cache[key] = mat;
      return mat;
    }

    async buildMesh(meshIndex) {
      const meshDef = this.json.meshes[meshIndex];
      const group = new THREE.Group();
      for (const prim of meshDef.primitives) {
        const geo = new THREE.BufferGeometry();
        if (prim.attributes.POSITION !== undefined) geo.setAttribute('position', this.getAccessor(prim.attributes.POSITION));
        if (prim.attributes.NORMAL !== undefined) geo.setAttribute('normal', this.getAccessor(prim.attributes.NORMAL));
        if (prim.attributes.TEXCOORD_0 !== undefined) geo.setAttribute('uv', this.getAccessor(prim.attributes.TEXCOORD_0));
        if (prim.indices !== undefined) geo.setIndex(this.getAccessor(prim.indices));
        if (!prim.attributes.NORMAL) geo.computeVertexNormals();
        const mat = await this.getMaterial(prim.material);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    }

    async buildNode(nodeIndex) {
      const nodeDef = this.json.nodes[nodeIndex];
      const obj = nodeDef.mesh !== undefined ? await this.buildMesh(nodeDef.mesh) : new THREE.Object3D();
      obj.name = nodeDef.name || '';
      if (nodeDef.matrix) {
        obj.matrix.fromArray(nodeDef.matrix);
        obj.matrix.decompose(obj.position, obj.quaternion, obj.scale);
      } else {
        if (nodeDef.translation) obj.position.fromArray(nodeDef.translation);
        if (nodeDef.rotation) obj.quaternion.fromArray(nodeDef.rotation);
        if (nodeDef.scale) obj.scale.fromArray(nodeDef.scale);
      }
      if (nodeDef.children) {
        for (const childIdx of nodeDef.children) {
          obj.add(await this.buildNode(childIdx));
        }
      }
      return obj;
    }

    async parse(onLoad, onError) {
      try {
        const scene = new THREE.Group();
        const sceneIdx = this.json.scene || 0;
        const sceneDef = (this.json.scenes && this.json.scenes[sceneIdx]) || { nodes: [] };
        for (const nodeIdx of (sceneDef.nodes || [])) {
          scene.add(await this.buildNode(nodeIdx));
        }
        if (onLoad) onLoad({ scene: scene, scenes: [scene], animations: [] });
      } catch (err) {
        if (onError) onError(err);
        else console.error('GLTFParser error:', err);
      }
    }
  }

  THREE.GLTFLoader = GLTFLoader;
})();

